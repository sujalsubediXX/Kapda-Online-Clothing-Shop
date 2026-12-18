import { Router } from "express";
import { z } from "zod";
import crypto from "node:crypto";
import { Order } from "../models/Order.js";
import { Cart } from "../models/Cart.js";
import { User } from "../models/User.js";
import { requireAuth, uid } from "../middleware/auth.js";
import { priceCart } from "../utils/pricing.js";
import { releaseStock, reserveStock } from "../utils/stock.js";
import { badRequest, conflict, notFound } from "../utils/errors.js";
import { config } from "../config.js";
import { khaltiInitiate, khaltiLookup } from "../utils/khalti.js";

export const ordersRouter = Router();
export const paymentsRouter = Router();

const orderNumber = () => `KP${new Date().toISOString().slice(2, 10).replace(/-/g, "")}${crypto.randomInt(1000, 9999)}`;

async function startKhalti(order: InstanceType<typeof Order>, customerName: string) {
  const r = await khaltiInitiate({
    orderId: String(order._id),
    orderNumber: order.number,
    amountNpr: order.total ?? 0,
    returnUrl: `${config.PUBLIC_URL}/api/payments/khalti/return`,
    websiteUrl: config.PUBLIC_URL,
    name: customerName,
  });
  order.khaltiPidx = r.pidx;
  await order.save();
  return r.payment_url;
}

const createSchema = z.object({
  addressId: z.string(),
  paymentMethod: z.enum(["cod", "khalti"]),
});

ordersRouter.use(requireAuth);

ordersRouter.post("/", async (req, res) => {
  const b = createSchema.parse(req.body);
  if (b.paymentMethod === "khalti" && !config.khaltiEnabled) throw badRequest("Online payment isn't available right now. Choose Cash on Delivery.");

  const user = await User.findById(uid(req));
  const addr = user?.addresses.id(b.addressId);
  if (!user || !addr) throw badRequest("Choose a delivery address.");

  const cart = await Cart.findOne({ user: user._id });
  if (!cart || cart.items.length === 0) throw badRequest("Your bag is empty.");

  const totals = await priceCart(cart.items.map((i) => ({ product: i.product, size: i.size, color: i.color, qty: i.qty })), cart.couponCode);
  if (totals.lines.length !== cart.items.length) throw conflict("Some items in your bag are no longer available. Review your bag and try again.");
  const bad = totals.lines.find((l) => !l.available);
  if (bad) throw conflict(`${bad.title} (${bad.size}, ${bad.color}) has only ${bad.stock} left. Update your bag and try again.`);

  const items = totals.lines.map((l) => ({ product: l.product, title: l.title, image: l.image, size: l.size, color: l.color, price: l.price, qty: l.qty }));
  await reserveStock(items);

  let order;
  try {
    order = await Order.create({
      number: orderNumber(),
      user: user._id,
      items,
      shippingAddress: { fullName: addr.fullName, phone: addr.phone, line1: addr.line1, line2: addr.line2, city: addr.city, district: addr.district },
      subtotal: totals.subtotal,
      shipping: totals.shipping,
      discount: totals.discount,
      total: totals.total,
      currency: totals.currency,
      couponCode: totals.couponCode,
      paymentMethod: b.paymentMethod,
      statusHistory: [{ status: "placed" }],
    });
  } catch (e) {
    await releaseStock(items);
    throw e;
  }
  await Cart.deleteOne({ user: user._id });

  let paymentUrl: string | null = null;
  if (b.paymentMethod === "khalti") {
    try { paymentUrl = await startKhalti(order, user.name); } catch (e) { console.error("khalti initiate failed", e); }
  }
  res.status(201).json({ order, paymentUrl });
});

ordersRouter.get("/", async (req, res) => {
  const items = await Order.find({ user: uid(req) }).sort({ createdAt: -1 }).limit(100).lean();
  res.json({ items });
});

ordersRouter.get("/:id", async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: uid(req) }).lean();
  if (!order) throw notFound("We couldn't find that order.");
  res.json({ order });
});

/** Retry online payment for an unpaid Khalti order. */
ordersRouter.post("/:id/pay", async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: uid(req) });
  if (!order) throw notFound();
  if (order.paymentMethod !== "khalti" || order.paymentStatus === "paid" || order.status === "cancelled") throw badRequest("This order doesn't need a payment.");
  const user = await User.findById(uid(req));
  res.json({ paymentUrl: await startKhalti(order, user?.name ?? "Customer") });
});

ordersRouter.post("/:id/cancel", async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: uid(req) });
  if (!order) throw notFound();
  if (!["placed", "confirmed"].includes(order.status)) throw badRequest("This order has already shipped and can't be cancelled.");
  if (order.paymentStatus === "paid") throw badRequest("This order is already paid. Contact support to cancel and refund it.");
  order.status = "cancelled";
  order.statusHistory.push({ status: "cancelled", at: new Date() });
  await order.save();
  await releaseStock(order.items);
  res.json({ order });
});

/** Khalti redirects the customer's browser here after payment. We verify server-side, then bounce into the app. */
paymentsRouter.get("/khalti/return", async (req, res) => {
  const pidx = String(req.query.pidx ?? "");
  const orderId = String(req.query.purchase_order_id ?? "");
  const back = (status: string) => res.redirect(`${config.APP_SCHEME}://payment-result?orderId=${encodeURIComponent(orderId)}&status=${status}`);
  if (!pidx || !orderId) return back("failed");

  const order = await Order.findOne({ _id: orderId, khaltiPidx: pidx });
  if (!order) return back("failed");
  if (order.paymentStatus === "paid") return back("paid");

  try {
    const r = await khaltiLookup(pidx);
    const amountOk = r.total_amount === Math.round((order.total ?? 0) * 100);
    if (r.status === "Completed" && amountOk) {
      order.paymentStatus = "paid";
      if (order.status === "placed") { order.status = "confirmed"; order.statusHistory.push({ status: "confirmed", at: new Date() }); }
      await order.save();
      return back("paid");
    }
    if (["User canceled", "Expired", "Failed"].some((s) => r.status.toLowerCase() === s.toLowerCase())) {
      order.paymentStatus = "failed";
      await order.save();
      return back("failed");
    }
    return back("pending");
  } catch {
    return back("pending");
  }
});
