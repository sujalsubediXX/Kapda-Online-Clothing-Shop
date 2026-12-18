import { Router } from "express";
import { z } from "zod";
import { User } from "../models/User.js";
import { Product } from "../models/Product.js";
import { requireAuth, uid } from "../middleware/auth.js";
import { notFound } from "../utils/errors.js";

export const meRouter = Router();
meRouter.use(requireAuth);

const addressSchema = z.object({
  label: z.string().trim().max(30).default("Home"),
  fullName: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(7).max(20),
  line1: z.string().trim().min(3).max(160),
  line2: z.string().trim().max(160).optional(),
  city: z.string().trim().min(2).max(80),
  district: z.string().trim().max(80).optional(),
  isDefault: z.boolean().default(false),
});

meRouter.get("/addresses", async (req, res) => {
  const u = await User.findById(uid(req));
  res.json({ items: u?.addresses ?? [] });
});

meRouter.post("/addresses", async (req, res) => {
  const b = addressSchema.parse(req.body);
  const u = await User.findById(uid(req));
  if (!u) throw notFound();
  if (b.isDefault || u.addresses.length === 0) u.addresses.forEach((a) => (a.isDefault = false));
  u.addresses.push({ ...b, isDefault: b.isDefault || u.addresses.length === 0 } as never);
  if (u.addresses.length > 10) u.addresses.shift();
  await u.save();
  res.status(201).json({ items: u.addresses });
});

meRouter.put("/addresses/:id", async (req, res) => {
  const b = addressSchema.parse(req.body);
  const u = await User.findById(uid(req));
  const a = u?.addresses.id(req.params.id);
  if (!u || !a) throw notFound();
  if (b.isDefault) u.addresses.forEach((x) => (x.isDefault = false));
  a.set(b);
  await u.save();
  res.json({ items: u.addresses });
});

meRouter.delete("/addresses/:id", async (req, res) => {
  const u = await User.findById(uid(req));
  if (!u) throw notFound();
  u.addresses.pull({ _id: req.params.id });
  if (u.addresses.length && !u.addresses.some((a) => a.isDefault)) u.addresses[0]!.isDefault = true;
  await u.save();
  res.json({ items: u.addresses });
});

const wishlistView = async (id: string) => {
  const u = await User.findById(id);
  const items = await Product.find({ _id: { $in: u?.wishlist ?? [] }, isActive: true })
    .select("title slug price compareAtPrice images category gender ratingAvg ratingCount colors sizes featured")
    .lean();
  return { items, ids: items.map((p) => String(p._id)) };
};

meRouter.get("/wishlist", async (req, res) => res.json(await wishlistView(uid(req))));
meRouter.put("/wishlist/:productId", async (req, res) => {
  if (!(await Product.exists({ _id: req.params.productId }))) throw notFound();
  await User.updateOne({ _id: uid(req) }, { $addToSet: { wishlist: req.params.productId } });
  res.json(await wishlistView(uid(req)));
});
meRouter.delete("/wishlist/:productId", async (req, res) => {
  await User.updateOne({ _id: uid(req) }, { $pull: { wishlist: req.params.productId } });
  res.json(await wishlistView(uid(req)));
});
