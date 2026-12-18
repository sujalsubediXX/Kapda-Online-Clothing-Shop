import { Types } from "mongoose";
import { Product } from "../models/Product.js";
import { Coupon } from "../models/Coupon.js";
import { config } from "../config.js";

export interface CartInputItem { product: Types.ObjectId | string; size: string; color: string; qty: number }

export interface PricedLine {
  product: string;
  title: string;
  image: string;
  size: string;
  color: string;
  price: number;
  qty: number;
  stock: number;
  available: boolean;
}

export interface Totals {
  lines: PricedLine[];
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
  couponCode: string | null;
  couponError: string | null;
  currency: string;
  freeShippingOver: number;
}

export async function applyCoupon(code: string | undefined | null, subtotal: number) {
  if (!code) return { discount: 0, code: null as string | null, error: null as string | null };
  const c = await Coupon.findOne({ code: code.trim().toUpperCase(), active: true });
  if (!c || (c.expiresAt && c.expiresAt < new Date())) return { discount: 0, code: null, error: "This code isn't valid or has expired." };
  if (subtotal < (c.minSubtotal ?? 0)) {
    return { discount: 0, code: null, error: `Spend ${config.CURRENCY} ${c.minSubtotal} or more to use this code.` };
  }
  let d = c.type === "percent" ? Math.round((subtotal * c.value) / 100) : c.value;
  if (c.maxDiscount) d = Math.min(d, c.maxDiscount);
  d = Math.min(d, subtotal);
  return { discount: d, code: c.code, error: null };
}

export async function priceCart(items: CartInputItem[], couponCode?: string | null): Promise<Totals> {
  const ids = [...new Set(items.map((i) => String(i.product)))];
  const products = await Product.find({ _id: { $in: ids }, isActive: true });
  const byId = new Map(products.map((p) => [String(p._id), p]));

  const lines: PricedLine[] = [];
  for (const it of items) {
    const p = byId.get(String(it.product));
    if (!p) continue;
    const variant = p.variants.find((v) => v.size === it.size && v.color === it.color);
    const stock = variant?.stock ?? 0;
    lines.push({
      product: String(p._id),
      title: p.title,
      image: p.images[0] ?? "",
      size: it.size,
      color: it.color,
      price: p.price,
      qty: it.qty,
      stock,
      available: stock >= it.qty,
    });
  }

  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const coupon = await applyCoupon(couponCode, subtotal);
  const shipping = subtotal === 0 || subtotal - coupon.discount >= config.FREE_SHIPPING_OVER ? 0 : config.SHIPPING_FLAT;
  return {
    lines,
    subtotal,
    shipping,
    discount: coupon.discount,
    total: subtotal - coupon.discount + shipping,
    couponCode: coupon.code,
    couponError: coupon.error,
    currency: config.CURRENCY,
    freeShippingOver: config.FREE_SHIPPING_OVER,
  };
}
