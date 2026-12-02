import { z } from "zod";
import { db } from "@/lib/db";
import { audit, badRequest, notFound, route } from "@/lib/api";
import { changeOrderStatus, ORDER_STATUSES } from "@/server/admin";

export const dynamic = "force-dynamic";
type P = { id: string };

export const GET = route<unknown, P>({ auth: "admin" }, async ({ params }) => {
  const o = await db.order.findUnique({ where: { id: params.id }, include: { items: true, events: { orderBy: { createdAt: "asc" } }, user: { select: { id: true, name: true, email: true } } } });
  if (!o) throw notFound("Order not found.");
  return o;
});

const url = z.string().trim().max(400).refine((v) => v === "" || /^https?:\/\//i.test(v), "Use a full link that starts with https://");
const status = z.object({
  status: z.enum(ORDER_STATUSES), note: z.string().trim().max(300).default(""),
  trackingNote: z.string().trim().max(300).optional(), carrier: z.string().trim().max(80).optional(), trackingNumber: z.string().trim().max(80).optional(), trackingUrl: url.optional(),
  eta: z.string().trim().refine((v) => v === "" || !Number.isNaN(Date.parse(v)), "Choose a valid date.").optional(),
});
export const PATCH = route<z.infer<typeof status>, P>({ auth: "admin", body: status }, async ({ user, body, params }) => {
  await changeOrderStatus(user!, params.id, body.status, body.note, { trackingNote: body.trackingNote, carrier: body.carrier, trackingNumber: body.trackingNumber, trackingUrl: body.trackingUrl, eta: body.eta });
  return { ok: true };
});

const pay = z.object({ paymentStatus: z.enum(["PAID", "REFUNDED", "PENDING", "FAILED"]) });
export const PUT = route<z.infer<typeof pay>, P>({ auth: "admin", body: pay }, async ({ user, body, params }) => {
  const o = await db.order.findUnique({ where: { id: params.id } });
  if (!o) throw notFound("Order not found.");
  if (body.paymentStatus === "REFUNDED" && o.paymentStatus !== "PAID") throw badRequest("Only a paid order can be marked refunded.");
  if (o.paymentStatus === body.paymentStatus) return { ok: true };
  await db.$transaction([
    db.order.update({ where: { id: o.id }, data: { paymentStatus: body.paymentStatus } }),
    db.orderEvent.create({ data: { orderId: o.id, status: o.status, note: `Payment marked ${body.paymentStatus.toLowerCase()}.` } }),
  ]);
  await audit(user, "order.payment", "Order", o.id, `${o.number}: ${o.paymentStatus} to ${body.paymentStatus}`);
  return { ok: true };
});
