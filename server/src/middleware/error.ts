import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import mongoose from "mongoose";
import { ApiError } from "../utils/errors.js";
import { config } from "../config.js";

export function notFoundHandler(_req: Request, res: Response) {
  res.status(404).json({ error: { message: "Route not found.", code: "NOT_FOUND" } });
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ApiError) {
    return res.status(err.status).json({ error: { message: err.message, code: err.code } });
  }
  if (err instanceof ZodError) {
    const fields: Record<string, string> = {};
    for (const i of err.issues) fields[i.path.join(".") || "_"] ??= i.message;
    const first = err.issues[0];
    return res.status(400).json({
      error: { message: first ? `${first.path.join(".") || "Request"}: ${first.message}` : "Invalid request.", code: "VALIDATION", fields },
    });
  }
  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({ error: { message: "Invalid id.", code: "BAD_REQUEST" } });
  }
  if ((err as { code?: number })?.code === 11000) {
    return res.status(409).json({ error: { message: "That value is already in use.", code: "CONFLICT" } });
  }
  console.error(`[${req.method} ${req.originalUrl}]`, err);
  res.status(500).json({
    error: { message: config.isProd ? "Something went wrong on our side. Please try again." : String((err as Error)?.message), code: "INTERNAL" },
  });
}
