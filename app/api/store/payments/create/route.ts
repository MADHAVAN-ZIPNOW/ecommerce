import { z } from "zod";
import { route, notFound, badRequest } from "@/lib/api";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { getAccessibleOrder } from "@/server/orders";
import { createRazorpayOrder, razorpayEnabled } from "@/server/payments";

/** Starts a Razorpay payment for an unpaid online order. Returns only the public key id and the Razorpay order id (never the secret). */
export const POST = route({ auth: "none", body: z.object({ number: z.string().trim().min(5).max(30) }) }, async ({ user, body }) => {
  if (!razorpayEnabled()) throw badRequest("Online payment is not available.");
  const o = await getAccessibleOrder(body.number, user);
  if (!o) throw notFound("Order not found.");
  if (o.paymentMethod !== "ONLINE" || o.paymentStatus !== "PENDING" || o.status !== "PLACED") throw badRequest("This order does not need a payment.");
  const rzpId = await createRazorpayOrder({ number: o.number, total: o.total });
  await db.order.update({ where: { id: o.id }, data: { paymentRef: rzpId } });
  const s = await getSettings();
  return { keyId: process.env.RAZORPAY_KEY_ID, razorpayOrderId: rzpId, amount: o.total, currency: "INR", name: s["store.name"], email: o.email, phone: o.phone };
});
