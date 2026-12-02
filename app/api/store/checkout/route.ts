import { route } from "@/lib/api";
import { getSettings } from "@/lib/settings";
import { checkoutSchema } from "@/features/checkout/schema";
import { placeOrder, releaseStaleOnlineOrders } from "@/server/orders";
import { razorpayEnabled } from "@/server/payments";

/** Places an order. Only product ids, quantities and the coupon code are used from the request; every price is read again from the database. */
export const POST = route({ auth: "none", body: checkoutSchema }, async ({ user, body }) => {
  const s = await getSettings();
  void releaseStaleOnlineOrders();
  const order = await placeOrder(body, user, { codEnabled: s["cod.enabled"] === "on", onlineEnabled: razorpayEnabled() });
  return { ok: true, number: order.number, total: order.total, paymentMethod: order.paymentMethod };
});
