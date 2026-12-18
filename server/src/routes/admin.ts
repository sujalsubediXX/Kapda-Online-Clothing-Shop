import { Router } from "express";
import { z } from "zod";
import { Product, CATEGORIES, GENDERS } from "../models/Product.js";
import { Order, ORDER_STATUSES } from "../models/Order.js";
import { Coupon } from "../models/Coupon.js";
import { User } from "../models/User.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";
import { notFound, badRequest } from "../utils/errors.js";
import { releaseStock } from "../utils/stock.js";

export const adminRouter = Router();
adminRouter.use(requireAuth, requireAdmin);

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const productSchema = z.object({
  title: z.string().trim().min(2).max(140),
  description: z.string().max(4000).default(""),
  brand: z.string().max(80).default("Kapada"),
  category: z.enum(CATEGORIES),
  gender: z.enum(GENDERS).default("unisex"),
  price: z.number().min(0),
  compareAtPrice: z.number().min(0).optional(),
  images: z.array(z.url()).max(10).default([]),
  colors: z.array(z.object({ name: z.string(), hex: z.string() })).default([]),
  sizes: z.array(z.string()).default([]),
  variants: z.array(z.object({ size: z.string(), color: z.string(), stock: z.number().int().min(0), sku: z.string().optional() })).default([]),
  material: z.string().optional(),
  careInstructions: z.string().optional(),
  tags: z.array(z.string()).default([]),
  featured: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

adminRouter.get("/products", async (_req, res) => res.json({ items: await Product.find().sort({ createdAt: -1 }).limit(500).lean() }));

adminRouter.post("/products", async (req, res) => {
  const b = productSchema.parse(req.body);
  const slug = `${slugify(b.title)}-${Math.random().toString(36).slice(2, 6)}`;
  res.status(201).json({ product: await Product.create({ ...b, slug }) });
});

adminRouter.put("/products/:id", async (req, res) => {
  const b = productSchema.partial().parse(req.body);
  const p = await Product.findByIdAndUpdate(req.params.id, b, { new: true });
  if (!p) throw notFound();
  res.json({ product: p });
});

adminRouter.delete("/products/:id", async (req, res) => {
  // soft delete keeps order history intact
  await Product.updateOne({ _id: req.params.id }, { isActive: false });
  res.json({ ok: true });
});

adminRouter.get("/orders", async (req, res) => {
  const status = z.enum(ORDER_STATUSES).optional().parse(req.query.status);
  const items = await Order.find(status ? { status } : {}).sort({ createdAt: -1 }).limit(200).populate("user", "name email phone").lean();
  res.json({ items });
});

const NEXT: Record<string, string[]> = {
  placed: ["confirmed", "cancelled"],
  confirmed: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

adminRouter.patch("/orders/:id/status", async (req, res) => {
  const { status } = z.object({ status: z.enum(ORDER_STATUSES) }).parse(req.body);
  const order = await Order.findById(req.params.id);
  if (!order) throw notFound();
  if (!NEXT[order.status]?.includes(status)) throw badRequest(`An order that is ${order.status} can't move to ${status}.`);
  order.status = status;
  order.statusHistory.push({ status, at: new Date() });
  if (status === "delivered" && order.paymentMethod === "cod") order.paymentStatus = "paid";
  await order.save();
  if (status === "cancelled") await releaseStock(order.items);
  res.json({ order });
});

adminRouter.post("/coupons", async (req, res) => {
  const b = z.object({
    code: z.string().trim().min(3).max(30),
    type: z.enum(["percent", "fixed"]),
    value: z.number().min(1),
    minSubtotal: z.number().min(0).default(0),
    maxDiscount: z.number().min(0).optional(),
    expiresAt: z.coerce.date().optional(),
  }).parse(req.body);
  res.status(201).json({ coupon: await Coupon.create(b) });
});

adminRouter.get("/stats", async (_req, res) => {
  const [orders, customers, products, revenue] = await Promise.all([
    Order.countDocuments(),
    User.countDocuments({ role: "customer" }),
    Product.countDocuments({ isActive: true }),
    Order.aggregate([{ $match: { status: { $ne: "cancelled" } } }, { $group: { _id: null, total: { $sum: "$total" } } }]),
  ]);
  res.json({ orders, customers, products, revenue: revenue[0]?.total ?? 0 });
});
