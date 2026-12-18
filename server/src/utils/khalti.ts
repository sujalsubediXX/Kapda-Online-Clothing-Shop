import { config } from "../config.js";
import { ApiError } from "./errors.js";

async function call<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${config.KHALTI_BASE_URL}${path}`, {
    method: "POST",
    headers: { Authorization: `Key ${config.KHALTI_SECRET_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as T;
  if (!res.ok) {
    console.error("Khalti error", res.status, data);
    throw new ApiError(502, "Payment provider rejected the request. Please try again or choose Cash on Delivery.", "PAYMENT_PROVIDER");
  }
  return data;
}

/** Amount is in NPR; Khalti expects paisa. */
export const khaltiInitiate = (p: { orderId: string; orderNumber: string; amountNpr: number; returnUrl: string; websiteUrl: string; name?: string }) =>
  call<{ pidx: string; payment_url: string }>("/epayment/initiate/", {
    return_url: p.returnUrl,
    website_url: p.websiteUrl,
    amount: Math.round(p.amountNpr * 100),
    purchase_order_id: p.orderId,
    purchase_order_name: `Order ${p.orderNumber}`,
    customer_info: p.name ? { name: p.name } : undefined,
  });

export const khaltiLookup = (pidx: string) =>
  call<{ pidx: string; status: string; total_amount: number }>("/epayment/lookup/", { pidx });
