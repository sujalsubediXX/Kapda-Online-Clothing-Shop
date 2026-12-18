import { Schema, model } from "mongoose";

const cartSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    couponCode: String,
    items: [
      {
        product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
        size: { type: String, required: true },
        color: { type: String, required: true },
        qty: { type: Number, required: true, min: 1, max: 20 },
      },
    ],
  },
  { timestamps: true }
);

export const Cart = model("Cart", cartSchema);
