import { Schema, model } from "mongoose";

const couponSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    type: { type: String, enum: ["percent", "fixed"], required: true },
    value: { type: Number, required: true, min: 0 },
    minSubtotal: { type: Number, default: 0 },
    maxDiscount: Number,
    active: { type: Boolean, default: true },
    expiresAt: Date,
  },
  { timestamps: true }
);

export const Coupon = model("Coupon", couponSchema);
