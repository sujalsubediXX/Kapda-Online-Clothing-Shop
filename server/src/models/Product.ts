import { Schema, model } from "mongoose";

export const CATEGORIES = ["tops", "bottoms", "dresses", "outerwear", "footwear", "accessories", "activewear"] as const;
export const GENDERS = ["men", "women", "kids", "unisex"] as const;

const variantSchema = new Schema(
  {
    size: { type: String, required: true },
    color: { type: String, required: true },
    stock: { type: Number, required: true, min: 0 },
    sku: String,
  },
  { _id: false }
);

const productSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true },
    description: { type: String, default: "" },
    brand: { type: String, default: "Kapada" },
    category: { type: String, enum: CATEGORIES, required: true, index: true },
    gender: { type: String, enum: GENDERS, default: "unisex", index: true },
    price: { type: Number, required: true, min: 0 },
    compareAtPrice: { type: Number, min: 0 },
    images: { type: [String], default: [] },
    colors: [{ _id: false, name: String, hex: String }],
    sizes: { type: [String], default: [] },
    variants: { type: [variantSchema], default: [] },
    material: String,
    careInstructions: String,
    tags: { type: [String], default: [] },
    featured: { type: Boolean, default: false, index: true },
    isActive: { type: Boolean, default: true, index: true },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

productSchema.index({ title: "text", description: "text", tags: "text", brand: "text" });
productSchema.index({ price: 1 });
productSchema.index({ createdAt: -1 });

export const Product = model("Product", productSchema);
