export interface User { id: string; name: string; email: string; phone: string; role: "customer" | "admin" }
export interface ColorOpt { name: string; hex: string }
export interface ProductCardT {
  _id: string; title: string; slug: string; price: number; compareAtPrice?: number; images: string[];
  category: string; gender: string; ratingAvg: number; ratingCount: number; colors: ColorOpt[]; sizes: string[]; featured?: boolean;
}
export interface Variant { size: string; color: string; stock: number }
export interface Product extends ProductCardT {
  description: string; brand: string; variants: Variant[]; material?: string; careInstructions?: string; tags: string[];
}
export interface Page<T> { items: T[]; page: number; pages: number; total: number }
export interface Review { _id: string; userName: string; rating: number; comment: string; verifiedPurchase: boolean; createdAt: string }
export interface CartLine {
  itemId: string; product: string; title: string; image: string; size: string; color: string;
  price: number; qty: number; stock: number; available: boolean;
}
export interface Cart {
  lines: CartLine[]; subtotal: number; shipping: number; discount: number; total: number; count: number;
  couponCode: string | null; couponError: string | null; currency: string; freeShippingOver: number;
}
export interface Address {
  _id: string; label: string; fullName: string; phone: string; line1: string; line2?: string; city: string; district?: string; isDefault: boolean;
}
export type AddressInput = Omit<Address, "_id">;
export type OrderStatus = "placed" | "confirmed" | "shipped" | "delivered" | "cancelled";
export interface Order {
  _id: string; number: string; items: { product: string; title: string; image: string; size: string; color: string; price: number; qty: number }[];
  shippingAddress: Omit<Address, "_id" | "label" | "isDefault">;
  subtotal: number; shipping: number; discount: number; total: number; currency: string; couponCode?: string;
  paymentMethod: "cod" | "khalti"; paymentStatus: "pending" | "paid" | "failed" | "refunded";
  status: OrderStatus; statusHistory: { status: OrderStatus; at: string }[]; createdAt: string;
}
export interface AppConfig { currency: string; shippingFlat: number; freeShippingOver: number; paymentMethods: ("cod" | "khalti")[] }
export interface Filters { categories: string[]; genders: string[]; sizes: string[]; price: { min: number; max: number } }
export interface ProductQuery {
  q?: string; category?: string; gender?: string; size?: string[]; minPrice?: number; maxPrice?: number;
  sort?: "newest" | "price_asc" | "price_desc" | "rating"; featured?: boolean; sale?: boolean;
}
