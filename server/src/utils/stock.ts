import { Product } from "../models/Product.js";
import { conflict } from "./errors.js";

interface StockLine { product: unknown; size?: string | null; color?: string | null; qty?: number | null; title?: string | null }

/** Atomically takes stock for every line, or takes nothing and throws. */
export async function reserveStock(lines: StockLine[]) {
  const done: StockLine[] = [];
  for (const l of lines) {
    const r = await Product.updateOne(
      { _id: l.product, variants: { $elemMatch: { size: l.size, color: l.color, stock: { $gte: l.qty } } } },
      { $inc: { "variants.$.stock": -(l.qty ?? 0) } }
    );
    if (r.modifiedCount !== 1) {
      await releaseStock(done);
      throw conflict(`${l.title ?? "An item"} (${l.size}, ${l.color}) just sold out or has less stock than you asked for.`);
    }
    done.push(l);
  }
}

export async function releaseStock(lines: StockLine[]) {
  for (const l of lines) {
    await Product.updateOne(
      { _id: l.product, variants: { $elemMatch: { size: l.size, color: l.color } } },
      { $inc: { "variants.$.stock": l.qty ?? 0 } }
    );
  }
}
