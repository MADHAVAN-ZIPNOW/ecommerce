import { createHmac, timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/api";
import { releaseUnpaid } from "./orders";
import { sendOrderPlacedEmail } from "./order-mail";

/* Razorpay (test mode is free). No SDK: plain fetch + HMAC. NOT tested against the live API (no keys were available when this was written).
 *
 * Stock rule: see placeOrder(). Online orders reserve stock at creation for 30 minutes. It is kept only once the payment signature is verified here;
 * a failed/cancelled payment (or expiry) cancels the order, sets paymentStatus FAILED and gives the stock back. */
export const razorpayEnabled = () => !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

export async function createRazorpayOrder(order: { number: string; total: number }) {
  const id = process.env.RAZORPAY_KEY_ID!, secret = process.env.RAZORPAY_KEY_SECRET!;
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Basic " + Buffer.from(`${id}:${secret}`).toString("base64") },
    body: JSON.stringify({ amount: order.total, currency: "INR", receipt: order.number, notes: { order: order.number } }),
  });
  const data = (await res.json().catch(() => ({}))) as { id?: string; error?: { description?: string } };
  if (!res.ok || !data.id) {
    console.error("[razorpay] order failed", data.error?.description);
    throw new HttpError(502, "Could not start the online payment. Please try again or choose Cash on Delivery.");
  }
  return data.id;
}

export function signatureOk(razorpayOrderId: string, paymentId: string, signature: string): boolean {
  const expected = createHmac("sha256", process.env.RAZORPAY_KEY_SECRET ?? "").update(`${razorpayOrderId}|${paymentId}`).digest("hex");
  const a = Buffer.from(expected), b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Marks the order PAID after the signature checks out. The Razorpay order id we stored in paymentRef must match, so a payment made for another order cannot be replayed. */
export async function confirmPayment(orderId: string, razorpayOrderId: string, paymentId: string, signature: string) {
  const o = await db.order.findUniqueOrThrow({ where: { id: orderId } });
  if (o.paymentMethod !== "ONLINE") throw new HttpError(400, "This order is not an online payment order.");
  if (o.paymentStatus === "PAID") return;                                  // already confirmed (double submit)
  if (o.paymentRef !== razorpayOrderId || !signatureOk(razorpayOrderId, paymentId, signature)) throw new HttpError(400, "We could not verify this payment.");
  if (o.status === "CANCELLED") {
    // the hold expired before the money arrived: record it for the admin so a refund can be made
    await db.order.update({ where: { id: orderId }, data: { paymentStatus: "PAID", paymentRef: paymentId } });
    await db.orderEvent.create({ data: { orderId, status: "CANCELLED", note: "Payment arrived after the order expired. A refund is needed." } });
    throw new HttpError(409, "Your payment arrived after the order expired. We will refund it; please place the order again.");
  }
  const r = await db.order.updateMany({ where: { id: orderId, paymentStatus: "PENDING" }, data: { paymentStatus: "PAID", paymentRef: paymentId } });
  if (r.count === 1) {
    await db.orderEvent.create({ data: { orderId, status: o.status, note: "Online payment received." } });
    void sendOrderPlacedEmail(orderId);
  }
}

export async function failPayment(orderId: string, reason: string) {
  await releaseUnpaid(orderId, `Online payment ${reason}.`);
}
