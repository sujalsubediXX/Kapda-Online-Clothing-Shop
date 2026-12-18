import { Schema, model } from "mongoose";

export const ORDER_STATUSES = ["placed", "confirmed", "shipped", "delivered", "cancelled"] as const;

const orderSchema = new Schema(
  {
    number: { type: String, required: true, unique: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    items: [
      {
        _id: false,
        product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
        title: String,
        image: String,
        size: String,
        color: String,
        price: Number,
        qty: Number,
      },
    ],
    shippingAddress: {
      fullName: String,
      phone: String,
      line1: String,
      line2: String,
      city: String,
      district: String,
    },
    subtotal: Number,
    shipping: Number,
    discount: { type: Number, default: 0 },
    total: Number,
    currency: { type: String, default: "NPR" },
    couponCode: String,
    paymentMethod: { type: String, enum: ["cod", "khalti"], required: true },
    paymentStatus: { type: String, enum: ["pending", "paid", "failed", "refunded"], default: "pending" },
    khaltiPidx: { type: String, index: true, sparse: true },
    status: { type: String, enum: ORDER_STATUSES, default: "placed", index: true },
    statusHistory: [{ _id: false, status: String, at: { type: Date, default: Date.now } }],
  },
  { timestamps: true }
);

export const Order = model("Order", orderSchema);
