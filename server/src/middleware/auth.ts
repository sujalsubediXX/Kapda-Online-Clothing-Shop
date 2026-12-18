import type { NextFunction, Request, Response } from "express";
import { verifyAccess } from "../utils/tokens.js";
import { forbidden, unauthorized } from "../utils/errors.js";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: { id: string; role: "customer" | "admin" };
    }
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) throw unauthorized();
  try {
    const p = verifyAccess(header.slice(7));
    req.auth = { id: p.sub, role: p.role };
    next();
  } catch {
    throw unauthorized("Your session expired. Please sign in again.");
  }
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  if (req.auth?.role !== "admin") throw forbidden();
  next();
}

/** Returns the signed-in user's id or throws; use after requireAuth. */
export const uid = (req: Request) => req.auth!.id;
