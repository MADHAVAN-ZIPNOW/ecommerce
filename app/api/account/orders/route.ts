import { route } from "@/lib/api";
import { db } from "@/lib/db";
import type { OrderStatus } from "@prisma/client";

const STATUSES = ["PLACED", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED", "RETURNED"];

/** The signed-in shopper's own orders (newest first). ?status=ACTIVE|PLACED|... filters. */
export const GET = route({ auth: "user" }, async ({ user, query }) => {
  const st = (query.get("status") ?? "").toUpperCase();
  const where = { userId: user!.uid, ...(st === "ACTIVE" ? { status: { in: ["PLACED", "CONFIRMED", "SHIPPED"] as OrderStatus[] } } : STATUSES.includes(st) ? { status: st as OrderStatus } : {}) };
  const rows = await db.order.findMany({ where, orderBy: { createdAt: "desc" }, take: 100, include: { items: { select: { name: true, qty: true, assetId: true } } } });
  return { orders: rows.map((o) => ({ number: o.number, status: o.status, paymentMethod: o.paymentMethod, paymentStatus: o.paymentStatus, total: o.total, createdAt: o.createdAt.toISOString(), items: o.items })) };
});
