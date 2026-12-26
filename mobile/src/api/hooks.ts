import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import { useAuth } from "../store/auth";
import type {
  Address, AddressInput, AppConfig, Cart, Filters, Order, Page, Product, ProductCardT, ProductQuery, Review, User,
} from "./types";

const qs = (q: ProductQuery & { page?: number; limit?: number }) => {
  const p = new URLSearchParams();
  Object.entries(q).forEach(([k, v]) => {
    if (v === undefined || v === "" || (Array.isArray(v) && !v.length)) return;
    p.set(k, Array.isArray(v) ? v.join(",") : String(v));
  });
  return p.toString();
};

const useSignedIn = () => useAuth((s) => s.status === "in");

export const useAppConfig = () =>
  useQuery({ queryKey: ["config"], queryFn: () => api<AppConfig>("/config", { auth: false }).catch(() => ({ currency: "NPR", shippingFlat: 150, freeShippingOver: 5000, paymentMethods: ["cod"] } as AppConfig)), staleTime: 3_600_000 });

export const useFilters = () => useQuery({ queryKey: ["filters"], queryFn: () => api<Filters>("/products/meta/filters", { auth: false }), staleTime: 600_000 });

export const useProducts = (query: ProductQuery, limit = 12) =>
  useInfiniteQuery({
    queryKey: ["products", query, limit],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => api<Page<ProductCardT>>(`/products?${qs({ ...query, page: pageParam, limit })}`, { auth: false }),
    getNextPageParam: (last) => (last.page < last.pages ? last.page + 1 : undefined),
  });

export const useProduct = (slug: string) =>
  useQuery({ queryKey: ["product", slug], queryFn: () => api<{ product: Product; related: ProductCardT[] }>(`/products/${slug}`, { auth: false }) });

export const useReviews = (productId?: string) =>
  useQuery({ queryKey: ["reviews", productId], enabled: !!productId, queryFn: () => api<{ items: Review[] }>(`/products/${productId}/reviews`, { auth: false }) });

export const useAddReview = (productId: string, slug: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (b: { rating: number; comment: string }) => api(`/products/${productId}/reviews`, { method: "POST", body: b }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["reviews", productId] }); qc.invalidateQueries({ queryKey: ["product", slug] }); },
  });
};

/* ---------- cart ---------- */
export const useCart = () => {
  const signedIn = useSignedIn();
  return useQuery({ queryKey: ["cart"], enabled: signedIn, queryFn: () => api<Cart>("/cart") });
};

const useCartMutation = <V,>(fn: (v: V) => Promise<Cart>) => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: (cart) => qc.setQueryData(["cart"], cart) });
};

export const useAddToCart = () =>
  useCartMutation((b: { productId: string; size: string; color: string; qty?: number }) => api<Cart>("/cart/items", { method: "POST", body: b }));
export const useUpdateCartItem = () =>
  useCartMutation((b: { itemId: string; qty: number }) => api<Cart>(`/cart/items/${b.itemId}`, { method: "PATCH", body: { qty: b.qty } }));
export const useRemoveCartItem = () => useCartMutation((itemId: string) => api<Cart>(`/cart/items/${itemId}`, { method: "DELETE" }));
export const useSetCoupon = () => useCartMutation((code: string | null) => api<Cart>("/cart/coupon", { method: "PUT", body: { code } }));

/* ---------- wishlist ---------- */
interface Wish { items: ProductCardT[]; ids: string[] }
export const useWishlist = () => {
  const signedIn = useSignedIn();
  return useQuery({ queryKey: ["wishlist"], enabled: signedIn, queryFn: () => api<Wish>("/me/wishlist") });
};
export const useToggleWishlist = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, on }: { id: string; on: boolean }) => api<Wish>(`/me/wishlist/${id}`, { method: on ? "PUT" : "DELETE" }),
    onMutate: async ({ id, on }) => {
      await qc.cancelQueries({ queryKey: ["wishlist"] });
      const prev = qc.getQueryData<Wish>(["wishlist"]);
      if (prev) qc.setQueryData<Wish>(["wishlist"], { ...prev, ids: on ? [...prev.ids, id] : prev.ids.filter((x) => x !== id) });
      return { prev };
    },
    onError: (_e, _v, ctx) => ctx?.prev && qc.setQueryData(["wishlist"], ctx.prev),
    onSettled: () => qc.invalidateQueries({ queryKey: ["wishlist"] }),
  });
};

/* ---------- addresses ---------- */
export const useAddresses = () => {
  const signedIn = useSignedIn();
  return useQuery({ queryKey: ["addresses"], enabled: signedIn, queryFn: () => api<{ items: Address[] }>("/me/addresses") });
};
export const useSaveAddress = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (b: { id?: string; data: AddressInput }) =>
      api<{ items: Address[] }>(b.id ? `/me/addresses/${b.id}` : "/me/addresses", { method: b.id ? "PUT" : "POST", body: b.data }),
    onSuccess: (d) => qc.setQueryData(["addresses"], d),
  });
};
export const useDeleteAddress = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api<{ items: Address[] }>(`/me/addresses/${id}`, { method: "DELETE" }),
    onSuccess: (d) => qc.setQueryData(["addresses"], d),
  });
};

/* ---------- orders ---------- */
export const useOrders = () => {
  const signedIn = useSignedIn();
  return useQuery({ queryKey: ["orders"], enabled: signedIn, queryFn: () => api<{ items: Order[] }>("/orders") });
};
export const useOrder = (id: string) =>
  useQuery({ queryKey: ["order", id], queryFn: () => api<{ order: Order }>(`/orders/${id}`) });

export const usePlaceOrder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (b: { addressId: string; paymentMethod: "cod" | "khalti" }) =>
      api<{ order: Order; paymentUrl: string | null }>("/orders", { method: "POST", body: b }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["cart"] }); qc.invalidateQueries({ queryKey: ["orders"] }); qc.invalidateQueries({ queryKey: ["products"] }); },
  });
};
export const usePayOrder = () => useMutation({ mutationFn: (id: string) => api<{ paymentUrl: string }>(`/orders/${id}/pay`, { method: "POST" }) });
export const useCancelOrder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api<{ order: Order }>(`/orders/${id}/cancel`, { method: "POST" }),
    onSuccess: (d) => { qc.setQueryData(["order", d.order._id], d); qc.invalidateQueries({ queryKey: ["orders"] }); },
  });
};

/* ---------- profile ---------- */
export const useUpdateProfile = () =>
  useMutation({
    mutationFn: (b: { name?: string; phone?: string }) => api<{ user: User }>("/auth/me", { method: "PATCH", body: b }),
    onSuccess: (d) => useAuth.getState().setUser(d.user),
  });
