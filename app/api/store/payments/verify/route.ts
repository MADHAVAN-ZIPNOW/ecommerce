import { z } from "zod";
import { route, notFound } from "@/lib/api";
import { getAccessibleOrder } from "@/server/orders";
import { confirmPayment } from "@/server/payments";

/** Checks the Razorpay signature (HMAC-SHA256) on the server; only then is the order marked PAID. */
export const POST = route({ auth: "none", body: z.object({ number: z.string().trim().min(5).max(30), razorpay_order_id: z.string().min(5).max(60), razorpay_payment_id: z.string().min(5).max(60), razorpay_signature: z.string().min(10).max(200) }) }, async ({ user, body }) => {
  const o = await getAccessibleOrder(body.number, user);
  if (!o) throw notFound("Order not found.");
  await confirmPayment(o.id, body.razorpay_order_id, body.razorpay_payment_id, body.razorpay_signature);
  return { ok: true, number: o.number };
});
