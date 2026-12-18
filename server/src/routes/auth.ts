import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { rateLimit } from "express-rate-limit";
import { User } from "../models/User.js";
import { requireAuth, uid } from "../middleware/auth.js";
import { signAccess, signRefresh, verifyRefresh, hashToken } from "../utils/tokens.js";
import { badRequest, conflict, unauthorized } from "../utils/errors.js";

export const authRouter = Router();

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: "draft-7", legacyHeaders: false });

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email().max(160),
  password: z.string().min(8, "Use at least 8 characters").max(100),
  phone: z.string().trim().max(20).optional(),
});
const loginSchema = z.object({ email: z.email(), password: z.string().min(1) });

const publicUser = (u: any) => ({ id: String(u._id), name: u.name, email: u.email, phone: u.phone ?? "", role: u.role });

async function issueTokens(user: any) {
  const accessToken = signAccess(String(user._id), user.role);
  const refreshToken = signRefresh(String(user._id));
  // keep the 5 most recent refresh sessions
  await User.updateOne({ _id: user._id }, { $push: { refreshTokens: { $each: [hashToken(refreshToken)], $slice: -5 } } });
  return { accessToken, refreshToken };
}

authRouter.post("/register", limiter, async (req, res) => {
  const b = registerSchema.parse(req.body);
  if (await User.exists({ email: b.email.toLowerCase() })) throw conflict("An account with this email already exists.");
  const user = await User.create({ name: b.name, email: b.email, phone: b.phone, passwordHash: await bcrypt.hash(b.password, 12) });
  res.status(201).json({ user: publicUser(user), ...(await issueTokens(user)) });
});

authRouter.post("/login", limiter, async (req, res) => {
  const b = loginSchema.parse(req.body);
  const user = await User.findOne({ email: b.email.toLowerCase() }).select("+passwordHash");
  if (!user || !(await bcrypt.compare(b.password, user.passwordHash))) throw unauthorized("Email or password is incorrect.");
  res.json({ user: publicUser(user), ...(await issueTokens(user)) });
});

authRouter.post("/refresh", limiter, async (req, res) => {
  const { refreshToken } = z.object({ refreshToken: z.string() }).parse(req.body);
  let sub: string;
  try { sub = verifyRefresh(refreshToken).sub; } catch { throw unauthorized(); }
  const h = hashToken(refreshToken);
  const user = await User.findOne({ _id: sub, refreshTokens: h }).select("+refreshTokens");
  if (!user) {
    // reuse of a rotated token: revoke every session for safety
    await User.updateOne({ _id: sub }, { $set: { refreshTokens: [] } });
    throw unauthorized();
  }
  await User.updateOne({ _id: sub }, { $pull: { refreshTokens: h } });
  res.json(await issueTokens(user));
});

authRouter.post("/logout", async (req, res) => {
  const { refreshToken } = z.object({ refreshToken: z.string().optional() }).parse(req.body ?? {});
  if (refreshToken) {
    try { await User.updateOne({ _id: verifyRefresh(refreshToken).sub }, { $pull: { refreshTokens: hashToken(refreshToken) } }); } catch { /* ignore */ }
  }
  res.json({ ok: true });
});

authRouter.get("/me", requireAuth, async (req, res) => {
  const user = await User.findById(uid(req));
  if (!user) throw unauthorized();
  res.json({ user: publicUser(user) });
});

authRouter.patch("/me", requireAuth, async (req, res) => {
  const b = z.object({ name: z.string().trim().min(2).max(80).optional(), phone: z.string().trim().max(20).optional() }).parse(req.body);
  const user = await User.findByIdAndUpdate(uid(req), b, { new: true });
  res.json({ user: publicUser(user) });
});

authRouter.post("/change-password", requireAuth, limiter, async (req, res) => {
  const b = z.object({ currentPassword: z.string(), newPassword: z.string().min(8).max(100) }).parse(req.body);
  const user = await User.findById(uid(req)).select("+passwordHash");
  if (!user || !(await bcrypt.compare(b.currentPassword, user.passwordHash))) throw badRequest("Current password is incorrect.");
  user.passwordHash = await bcrypt.hash(b.newPassword, 12);
  user.refreshTokens = [];
  await user.save();
  res.json({ ok: true });
});
