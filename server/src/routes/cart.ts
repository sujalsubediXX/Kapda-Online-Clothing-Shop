import { Router } from "express";
import { z } from "zod";
import { Cart } from "../models/Cart.js";
import { Product } from "../models/Product.js";
import { requireAuth, uid } from "../middleware/auth.js";
import { priceCart } from "../utils/pricing.js";
import { badRequest, notFound } from "../utils/errors.js";

export const cartRouter = Router();
cartRouter.use(requireAuth);

async function view(userId: string) {
  const cart = await Cart.findOne({ user: userId });
  const totals = await priceCart(cart?.items.map((i) => ({ product: i.product, size: i.size, color: i.color, qty: i.qty })) ?? [], cart?.couponCode);
  const withIds = totals.lines.map((l) => {
    const item = cart?.items.find((i) => String(i.product) === l.product && i.size === l.size && i.color === l.color);
    return { ...l, itemId: String(item?._id) };
  });
  return { ...totals, lines: withIds, count: withIds.reduce((s, l) => s + l.qty, 0) };
}

cartRouter.get("/", async (req, res) => res.json(await view(uid(req))));

cartRouter.post("/items", async (req, res) => {
  const b = z.object({ productId: z.string(), size: z.string(), color: z.string(), qty: z.number().int().min(1).max(10).default(1) }).parse(req.body);
  const product = await Product.findOne({ _id: b.productId, isActive: true });
  if (!product) throw notFound("That product is no longer available.");
  const variant = product.variants.find((v) => v.size === b.size && v.color === b.color);
  if (!variant || variant.stock < 1) throw badRequest("That size and colour is sold out.");

  const cart = (await Cart.findOne({ user: uid(req) })) ?? new Cart({ user: uid(req), items: [] });
  const existing = cart.items.find((i) => String(i.product) === b.productId && i.size === b.size && i.color === b.color);
  const nextQty = Math.min((existing?.qty ?? 0) + b.qty, variant.stock, 10);
  if (existing) existing.qty = nextQty;
  else cart.items.push({ product: product._id, size: b.size, color: b.color, qty: nextQty } as never);
  await cart.save();
  res.status(201).json(await view(uid(req)));
});

cartRouter.patch("/items/:itemId", async (req, res) => {
  const { qty } = z.object({ qty: z.number().int().min(1).max(10) }).parse(req.body);
  const cart = await Cart.findOne({ user: uid(req) });
  const item = cart?.items.id(req.params.itemId);
  if (!cart || !item) throw notFound("That item isn't in your bag.");
  const p = await Product.findById(item.product);
  const stock = p?.variants.find((v) => v.size === item.size && v.color === item.color)?.stock ?? 0;
  item.qty = Math.max(1, Math.min(qty, stock || 1));
  await cart.save();
  res.json(await view(uid(req)));
});

cartRouter.delete("/items/:itemId", async (req, res) => {
  await Cart.updateOne({ user: uid(req) }, { $pull: { items: { _id: req.params.itemId } } });
  res.json(await view(uid(req)));
});

cartRouter.put("/coupon", async (req, res) => {
  const { code } = z.object({ code: z.string().trim().max(40).nullable() }).parse(req.body);
  await Cart.updateOne({ user: uid(req) }, { couponCode: code ? code.toUpperCase() : null }, { upsert: true });
  res.json(await view(uid(req)));
});

cartRouter.delete("/", async (req, res) => {
  await Cart.deleteOne({ user: uid(req) });
  res.json(await view(uid(req)));
});
