import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { config } from "../config.js";

export interface AccessPayload { sub: string; role: "customer" | "admin" }

export const signAccess = (sub: string, role: AccessPayload["role"]) =>
  jwt.sign({ sub, role }, config.JWT_ACCESS_SECRET, { expiresIn: "15m" });

export const signRefresh = (sub: string) =>
  jwt.sign({ sub, jti: crypto.randomUUID() }, config.JWT_REFRESH_SECRET, { expiresIn: "30d" });

export const verifyAccess = (t: string) => jwt.verify(t, config.JWT_ACCESS_SECRET) as AccessPayload;
export const verifyRefresh = (t: string) => jwt.verify(t, config.JWT_REFRESH_SECRET) as { sub: string };

export const hashToken = (t: string) => crypto.createHash("sha256").update(t).digest("hex");
