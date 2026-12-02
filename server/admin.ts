import bcrypt from "bcryptjs";
import { randomInt } from "node:crypto";
import { db } from "@/lib/db";
import { badRequest, notFound, audit } from "@/lib/api";
import type { SessionUser } from "@/lib/session";
import { slugify } from "@/lib/utils";
import { sendOrderStatusEmail } from "@/server/order-mail";
import { checkTheme, HEX, type ThemeKey } from "@/features/admin/contrast";

export const ORDER_STATUSES = ["PLACED", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED", "RETURNED"] as const;
export type OrderStatusName = (typeof ORDER_STATUSES)[number];

/** A slug that is not used yet by another row of the same table. */
export async function uniqueSlug(table: "product" | "category", base: string, ignoreId?: string) {
  const root = slugify(base);
  for (let i = 0; i < 200; i++) {
    const slug = i === 0 ? root : `${root}-${i + 1}`;
    const hit = table === "product" ? await db.product.findUnique({ where: { slug } }) : await db.category.findUnique({ where: { slug } });
    if (!hit || hit.id === ignoreId) return slug;
  }
  return `${root}-${Date.now()}`;
}
export const suggestSku = async () => {
  for (let i = 0; i < 50; i++) {
    const sku = `LS-${randomInt(100000, 999999)}`;
    if (!(await db.product.findUnique({ where: { sku } }))) return sku;
  }
  return `LS-${Date.now()}`;
};

/** Number of admins that can still sign in. */
export const activeAdmins = () => db.user.count({ where: { role: "ADMIN", active: true } });
export async function assertNotLastAdmin(userId: string, why: string) {
  const u = await db.user.findUnique({ where: { id: userId } });
  if (u && u.role === "ADMIN" && u.active && (await activeAdmins()) <= 1) throw badRequest(`This is the last active admin, so it cannot be ${why}.`);
}
export const generatePassword = () => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  return Array.from({ length: 14 }, () => chars[randomInt(chars.length)]).join("") + "#7";
};
export const hashPassword = (p: string) => bcrypt.hash(p, 10);

/** Colours must stay readable: below 3:1 is refused. */
export function themeProblems(t: Record<ThemeKey, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of Object.keys(t) as ThemeKey[]) if (!HEX.test(t[k])) out[`theme.${k}`] = "Use a colour like #D4A03A.";
  if (Object.keys(out).length) return out;
  for (const c of checkTheme(t)) if (c.ratio < 2.5) out[`theme.${c.fg}`] = `${c.label} is unreadable (contrast ${c.ratio.toFixed(1)}:1, needs at least 2.5:1).`;
  return out;
}

const TERMINAL = ["CANCELLED", "RETURNED"];
/** Changes an order status, writes the timeline event, restores stock exactly once when cancelling or returning, e-mails the shopper. */
export type ShipInput = { trackingNote?: string; carrier?: string; trackingNumber?: string; trackingUrl?: string; eta?: string };
export async function changeOrderStatus(user: SessionUser, id: string, status: OrderStatusName, note: string, ship: ShipInput = {}) {
  const o = await db.order.findUnique({ where: { id }, include: { items: true } });
  if (!o) throw notFound("Order not found.");
  if (TERMINAL.includes(o.status)) throw badRequest(`This order is already ${o.status.toLowerCase()} and can no longer change.`);
  const shipData = {
    ...(ship.trackingNote !== undefined ? { trackingNote: ship.trackingNote } : {}), ...(ship.carrier !== undefined ? { carrier: ship.carrier } : {}),
    ...(ship.trackingNumber !== undefined ? { trackingNumber: ship.trackingNumber } : {}), ...(ship.trackingUrl !== undefined ? { trackingUrl: ship.trackingUrl } : {}),
    ...(ship.eta !== undefined ? { eta: ship.eta ? new Date(ship.eta) : null } : {}),
  };
  const hasShip = Object.keys(shipData).length > 0;
  if (o.status === status && !hasShip) throw badRequest("The order is already in that status.");
  const restore = TERMINAL.includes(status);
  const shippedText = status === "SHIPPED" && (ship.carrier || ship.trackingNumber) ? `Shipped${ship.carrier ? ` with ${ship.carrier}` : ""}${ship.trackingNumber ? `, tracking number ${ship.trackingNumber}` : ""}.` : "";
  await db.$transaction(async (tx) => {
    // the guard on the old status makes sure two quick clicks can never restore the stock twice
    const done = await tx.order.updateMany({ where: { id, status: o.status }, data: { status, ...shipData } });
    if (done.count !== 1) throw badRequest("The order was just changed by someone else. Reload and try again.");
    if (restore) for (const it of o.items) if (it.productId) await tx.product.updateMany({ where: { id: it.productId }, data: { stock: { increment: it.qty } } });
    await tx.orderEvent.create({ data: { orderId: id, status, note: note || shippedText || (restore ? "Stock returned to the shelf." : o.status === status ? "Shipping details updated." : "") } });
  });
  await audit(user, "order.status", "Order", id, `${o.number}: ${o.status} to ${status}${restore ? " (stock restored)" : ""}`);
  void sendOrderStatusEmail(id);
}

export async function dashboardData() {
  const since = new Date(Date.now() - 29 * 86400_000);
  since.setHours(0, 0, 0, 0);
  const live = { status: { notIn: ["CANCELLED", "RETURNED"] as ("CANCELLED" | "RETURNED")[] } };
  const [agg, orderCount, customers, products, lowCount, lowStock, recent, last30, byStatus, items, catCount, banners, themed, shipped] = await Promise.all([
    db.order.aggregate({ where: live, _sum: { total: true }, _count: true }),
    db.order.count(),
    db.user.count({ where: { role: "CUSTOMER" } }),
    db.product.count(),
    db.product.count({ where: { stock: { lte: 5 }, active: true } }),
    db.product.findMany({ where: { stock: { lte: 5 }, active: true }, orderBy: { stock: "asc" }, take: 8, select: { id: true, name: true, sku: true, stock: true } }),
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 6, select: { id: true, number: true, email: true, total: true, status: true, createdAt: true } }),
    db.order.findMany({ where: { createdAt: { gte: since }, ...live }, select: { createdAt: true, total: true } }),
    db.order.groupBy({ by: ["status"], _count: true }),
    db.orderItem.groupBy({ by: ["productId", "name"], where: { order: live }, _sum: { qty: true }, orderBy: { _sum: { qty: "desc" } }, take: 5 }),
    db.category.count(),
    db.banner.count({ where: { kind: "hero" } }),
    db.auditLog.count({ where: { action: "appearance.save" } }),
    db.auditLog.count({ where: { action: "settings.save" } }),
  ]);
  const days: Record<string, { day: string; sales: number; orders: number }> = {};
  const key = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  for (let i = 0; i < 30; i++) { const k = key(new Date(since.getTime() + i * 86400_000)); days[k] = { day: k, sales: 0, orders: 0 }; }
  for (const o of last30) { const d = days[key(o.createdAt)]; if (d) { d.sales += o.total; d.orders += 1; } }
  const revenue = agg._sum.total ?? 0;
  return {
    kpi: { revenue, orders: orderCount, customers, products, lowStock: lowCount, avgOrder: agg._count ? Math.round(revenue / agg._count) : 0 },
    daily: Object.values(days),
    byStatus: byStatus.map((s) => ({ status: s.status, count: s._count })),
    topProducts: items.map((i) => ({ name: i.name, units: i._sum.qty ?? 0 })),
    recent, lowStock,
    checklist: { category: catCount > 0, product: products > 0, banner: banners > 0, colours: themed > 0, shipping: shipped > 0 },
  };
}
