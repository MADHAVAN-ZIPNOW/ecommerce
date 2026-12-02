import { z } from "zod";
import { route, notFound } from "@/lib/api";
import { getAccessibleOrder } from "@/server/orders";
import { failPayment } from "@/server/payments";

/** The shopper closed the payment window or it failed: cancel the unpaid order and give the stock back (no effect on a paid order). */
export const POST = route({ auth: "none", body: z.object({ number: z.string().trim().min(5).max(30), reason: z.enum(["failed", "was cancelled"]).default("failed") }) }, async ({ user, body }) => {
  const o = await getAccessibleOrder(body.number, user);
  if (!o) throw notFound("Order not found.");
  await failPayment(o.id, body.reason);
  return { ok: true };
});
