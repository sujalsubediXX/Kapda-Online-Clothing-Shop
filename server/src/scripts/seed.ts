import mongoose from "mongoose";
import { config } from "../config.js";
import { Product } from "../models/Product.js";
import { Coupon } from "../models/Coupon.js";

// NOTE: placeholder photos from picsum.photos. Replace with your own product photos
// (upload to Cloudinary / S3 / any CDN and put the URLs in `images`).
const img = (seed: string) => [1, 2, 3].map((n) => `https://picsum.photos/seed/${seed}${n}/800/1000`);

const C = {
  black: { name: "Black", hex: "#1A1A1A" },
  white: { name: "White", hex: "#F4F4F2" },
  navy: { name: "Navy", hex: "#1B2A4A" },
  olive: { name: "Olive", hex: "#5B6236" },
  sand: { name: "Sand", hex: "#C8B79A" },
  red: { name: "Brick", hex: "#A23B2A" },
  blue: { name: "Indigo", hex: "#33477A" },
};
const LETTERS = ["S", "M", "L", "XL"];
const WAIST = ["28", "30", "32", "34"];
const SHOES = ["6", "7", "8", "9", "10"];
const ONE = ["One size"];

type Seed = {
  title: string; category: any; gender: any; price: number; was?: number; colors: (keyof typeof C)[]; sizes: string[];
  featured?: boolean; material: string; desc: string; tags: string[];
};

const seeds: Seed[] = [
  { title: "Heavyweight Boxy Tee", category: "tops", gender: "unisex", price: 1490, colors: ["black", "white", "sand"], sizes: LETTERS, featured: true, material: "100% combed cotton, 240 gsm", desc: "A dense, structured tee with a dropped shoulder and a clean rib collar that holds its shape wash after wash.", tags: ["tee", "basics", "cotton"] },
  { title: "Oxford Button-Down Shirt", category: "tops", gender: "men", price: 2890, was: 3490, colors: ["white", "blue"], sizes: LETTERS, material: "Cotton oxford", desc: "A softly brushed oxford with a relaxed collar roll. Wear it tucked or open over a tee.", tags: ["shirt", "formal", "oxford"] },
  { title: "Ribbed Knit Polo", category: "tops", gender: "women", price: 2190, colors: ["sand", "navy"], sizes: LETTERS, material: "Cotton-viscose rib knit", desc: "A fitted rib polo with a three-button placket, cut to sit just at the waist.", tags: ["polo", "knit"] },
  { title: "Straight Fit Selvedge Jeans", category: "bottoms", gender: "men", price: 4590, was: 5290, colors: ["blue", "black"], sizes: WAIST, featured: true, material: "12.5 oz selvedge denim", desc: "Mid-rise, straight through the leg, with a firm denim that breaks in to your shape.", tags: ["jeans", "denim"] },
  { title: "Pleated Wide-Leg Trousers", category: "bottoms", gender: "women", price: 3790, colors: ["black", "olive"], sizes: LETTERS, material: "Wool-blend twill", desc: "High-waisted with deep pleats and a fluid wide leg that moves when you walk.", tags: ["trousers", "workwear"] },
  { title: "Everyday Cargo Shorts", category: "bottoms", gender: "men", price: 2290, colors: ["olive", "sand"], sizes: WAIST, material: "Cotton ripstop", desc: "Knee-length shorts with two utility pockets and a drawcord hem.", tags: ["shorts", "summer"] },
  { title: "Linen Wrap Dress", category: "dresses", gender: "women", price: 4290, was: 4990, colors: ["sand", "red"], sizes: LETTERS, featured: true, material: "100% European linen", desc: "A midi wrap dress with adjustable ties and side pockets. Breathable and easy for warm days.", tags: ["dress", "linen", "summer"] },
  { title: "Printed Slip Dress", category: "dresses", gender: "women", price: 3490, colors: ["navy", "red"], sizes: LETTERS, material: "Satin-finish viscose", desc: "Bias-cut slip dress with thin adjustable straps and a gently cowled neckline.", tags: ["dress", "evening"] },
  { title: "Quilted Liner Jacket", category: "outerwear", gender: "unisex", price: 6490, colors: ["olive", "black"], sizes: LETTERS, featured: true, material: "Recycled nylon shell, polyfill", desc: "Light insulation for layering under a coat or wearing alone on cool mornings.", tags: ["jacket", "winter"] },
  { title: "Fleece Zip Hoodie", category: "outerwear", gender: "unisex", price: 3990, colors: ["navy", "sand", "black"], sizes: LETTERS, material: "400 gsm brushed fleece", desc: "A full-zip hoodie with a double-layer hood and kangaroo pockets, soft inside and out.", tags: ["hoodie", "fleece", "winter"] },
  { title: "Canvas Low-Top Sneakers", category: "footwear", gender: "unisex", price: 3290, colors: ["white", "black"], sizes: SHOES, featured: true, material: "Organic canvas, natural rubber sole", desc: "Clean low-profile sneakers with a cushioned insole and reinforced toe.", tags: ["sneakers", "shoes"] },
  { title: "Leather Chelsea Boots", category: "footwear", gender: "men", price: 8990, was: 10490, colors: ["black"], sizes: SHOES, material: "Full-grain leather, Goodyear welt", desc: "Resoleable Chelsea boots with elastic gussets and a pull tab.", tags: ["boots", "leather"] },
  { title: "Merino Beanie", category: "accessories", gender: "unisex", price: 1290, colors: ["black", "olive", "red"], sizes: ONE, material: "100% merino wool", desc: "A fine-gauge cuffed beanie that is warm without itch.", tags: ["beanie", "winter", "wool"] },
  { title: "Cotton Canvas Tote", category: "accessories", gender: "unisex", price: 1690, colors: ["sand", "black"], sizes: ONE, material: "12 oz cotton canvas", desc: "A roomy tote with an inner zip pocket and reinforced handles.", tags: ["bag", "tote"] },
  { title: "Seamless Training Tights", category: "activewear", gender: "women", price: 2790, colors: ["black", "navy"], sizes: LETTERS, material: "Nylon-elastane blend", desc: "High-rise tights with a flat waistband and four-way stretch that stays put during workouts.", tags: ["gym", "tights"] },
  { title: "Quick-Dry Running Tee", category: "activewear", gender: "men", price: 1790, colors: ["blue", "black", "red"], sizes: LETTERS, material: "Recycled polyester mesh", desc: "A featherweight tee with moisture-wicking panels and flatlock seams to prevent chafing.", tags: ["running", "gym"] },
];

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

await mongoose.connect(config.MONGODB_URI);
await Product.deleteMany({});
await Product.insertMany(
  seeds.map((s, i) => ({
    title: s.title,
    slug: slugify(s.title),
    description: s.desc,
    category: s.category,
    gender: s.gender,
    price: s.price,
    compareAtPrice: s.was,
    images: img(slugify(s.title)),
    colors: s.colors.map((c) => C[c]),
    sizes: s.sizes,
    variants: s.colors.flatMap((c) => s.sizes.map((size) => ({ size, color: C[c].name, stock: 5 + ((i + size.length) % 12), sku: `${slugify(s.title).slice(0, 8)}-${c}-${size}`.toUpperCase() }))),
    material: s.material,
    careInstructions: "Machine wash cold with like colours. Do not bleach. Dry flat or tumble low.",
    tags: s.tags,
    featured: !!s.featured,
  }))
);
await Coupon.deleteMany({ code: { $in: ["WELCOME10", "SAVE500"] } });
await Coupon.insertMany([
  { code: "WELCOME10", type: "percent", value: 10, minSubtotal: 2000, maxDiscount: 1000 },
  { code: "SAVE500", type: "fixed", value: 500, minSubtotal: 6000 },
]);
console.log(`Seeded ${seeds.length} products and 2 coupons (WELCOME10, SAVE500).`);
await mongoose.disconnect();
