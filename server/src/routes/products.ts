import { Router } from "express";
import { z } from "zod";
import mongoose from "mongoose";
import { Product, CATEGORIES, GENDERS } from "../models/Product.js";
import { Review } from "../models/Review.js";
import { Order } from "../models/Order.js";
import { requireAuth, uid } from "../middleware/auth.js";
import { User } from "../models/User.js";
import { badRequest, notFound } from "../utils/errors.js";

export const productsRouter = Router();

const listQuery = z.object({
  q: z.string().trim().max(80).optional(),
  category: z.enum(CATEGORIES).optional(),
  gender: z.enum(GENDERS).optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  size: z.string().optional(), // comma separated
  featured: z.enum(["true", "false"]).optional(),
  sale: z.enum(["true", "false"]).optional(),
  sort: z.enum(["newest", "price_asc", "price_desc", "rating", "relevance"]).default("newest"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(40).default(12),
});

const card = "title slug price compareAtPrice images category gender ratingAvg ratingCount colors sizes featured";

productsRouter.get("/", async (req, res) => {
  const q = listQuery.parse(req.query);
  const filter: Record<string, unknown> = { isActive: true };
  if (q.q) filter.$text = { $search: q.q };
  if (q.category) filter.category = q.category;
  if (q.gender) filter.gender = { $in: [q.gender, "unisex"] };
  if (q.featured === "true") filter.featured = true;
  if (q.sale === "true") filter.compareAtPrice = { $gt: 0 };
  if (q.minPrice !== undefined || q.maxPrice !== undefined) {
    filter.price = { ...(q.minPrice !== undefined && { $gte: q.minPrice }), ...(q.maxPrice !== undefined && { $lte: q.maxPrice }) };
  }
  if (q.size) filter.sizes = { $in: q.size.split(",").map((s) => s.trim()).filter(Boolean) };

  const sort: Record<string, 1 | -1> =
    q.sort === "price_asc" ? { price: 1 } : q.sort === "price_desc" ? { price: -1 } : q.sort === "rating" ? { ratingAvg: -1, ratingCount: -1 } : { createdAt: -1 };

  const [items, total] = await Promise.all([
    Product.find(filter).select(card).sort(sort).skip((q.page - 1) * q.limit).limit(q.limit).lean(),
    Product.countDocuments(filter),
  ]);
  res.json({ items, page: q.page, pages: Math.max(1, Math.ceil(total / q.limit)), total });
});

productsRouter.get("/meta/filters", async (_req, res) => {
  const [price] = await Product.aggregate([{ $match: { isActive: true } }, { $group: { _id: null, min: { $min: "$price" }, max: { $max: "$price" } } }]);
  const sizes: string[] = await Product.distinct("sizes", { isActive: true });
  res.json({ categories: CATEGORIES, genders: GENDERS, sizes, price: { min: price?.min ?? 0, max: price?.max ?? 0 } });
});

productsRouter.get("/:idOrSlug", async (req, res) => {
  const k = req.params.idOrSlug;
  const p = await Product.findOne(mongoose.isValidObjectId(k) ? { _id: k, isActive: true } : { slug: k, isActive: true }).lean();
  if (!p) throw notFound("We couldn't find that product.");
  const related = await Product.find({ category: p.category, _id: { $ne: p._id }, isActive: true }).select(card).limit(8).lean();
  res.json({ product: p, related });
});

productsRouter.get("/:id/reviews", async (req, res) => {
  const items = await Review.find({ product: req.params.id }).sort({ createdAt: -1 }).limit(50).lean();
  res.json({ items });
});

productsRouter.post("/:id/reviews", requireAuth, async (req, res) => {
  const b = z.object({ rating: z.number().int().min(1).max(5), comment: z.string().trim().max(1000).default("") }).parse(req.body);
  const product = await Product.findById(req.params.id);
  if (!product) throw notFound();
  const user = await User.findById(uid(req));
  if (!user) throw badRequest("Account not found.");
  const verified = !!(await Order.exists({ user: user._id, status: "delivered", "items.product": product._id }));
  await Review.findOneAndUpdate(
    { product: product._id, user: user._id },
    { rating: b.rating, comment: b.comment, userName: user.name.split(" ")[0] ?? user.name, verifiedPurchase: verified },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  const [agg] = await Review.aggregate([{ $match: { product: product._id } }, { $group: { _id: null, avg: { $avg: "$rating" }, n: { $sum: 1 } } }]);
  product.ratingAvg = Math.round((agg?.avg ?? 0) * 10) / 10;
  product.ratingCount = agg?.n ?? 0;
  await product.save();
  res.status(201).json({ ratingAvg: product.ratingAvg, ratingCount: product.ratingCount });
});
