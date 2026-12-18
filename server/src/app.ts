import express from "express";
import helmet from "helmet";
import cors from "cors";
import compression from "compression";
import morgan from "morgan";
import { rateLimit } from "express-rate-limit";
import { config } from "./config.js";
import { errorHandler, notFoundHandler } from "./middleware/error.js";
import { authRouter } from "./routes/auth.js";
import { productsRouter } from "./routes/products.js";
import { cartRouter } from "./routes/cart.js";
import { meRouter } from "./routes/me.js";
import { ordersRouter, paymentsRouter } from "./routes/orders.js";
import { adminRouter } from "./routes/admin.js";

export function createApp() {
  const app = express();
  app.set("trust proxy", 1);
  app.disable("x-powered-by");
  app.use(helmet());
  app.use(cors({ origin: config.corsOrigins.length ? config.corsOrigins : false }));
  app.use(compression());
  app.use(express.json({ limit: "100kb" }));
  if (config.NODE_ENV !== "test") app.use(morgan(config.isProd ? "combined" : "dev"));
  app.use("/api", rateLimit({ windowMs: 60_000, limit: 300, standardHeaders: "draft-7", legacyHeaders: false }));

  app.get("/health", (_req, res) => res.json({ ok: true, uptime: process.uptime() }));
  app.get("/api/config", (_req, res) =>
    res.json({ currency: config.CURRENCY, shippingFlat: config.SHIPPING_FLAT, freeShippingOver: config.FREE_SHIPPING_OVER, paymentMethods: config.khaltiEnabled ? ["cod", "khalti"] : ["cod"] })
  );

  app.use("/api/auth", authRouter);
  app.use("/api/products", productsRouter);
  app.use("/api/cart", cartRouter);
  app.use("/api/me", meRouter);
  app.use("/api/orders", ordersRouter);
  app.use("/api/payments", paymentsRouter);
  app.use("/api/admin", adminRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
