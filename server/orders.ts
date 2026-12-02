import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { HttpError, badRequest } from "@/lib/api";
import type { SessionUser } from "@/lib/session";
import type { CheckoutInput } from "@/features/checkout/schema";
import { priceCart } from "./pricing";
import { sendOrderPlacedEmail, sendOrderStatusEmail } from "./order-mail";

/* ---------------- tiny in-memory brake (per process) ---------------- */
const hits = new Map<string, number[]>();
export function rateLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (list.length >= max) { hits.set(key, list); return false; }
  list.push(now); hits.set(key, list);
  return true;
}

/* ---------------- who may read an order ----------------
 * Owner: the signed-in shopper whose id is on the order (admins may read too).
 * Guest: a signed, httpOnly cookie (`ls_orders`) listing order numbers this browser has proven it owns, either by
 * placing the order here or by entering order number + email on /track. Order numbers alone never open anything. */
const GUEST_COOKIE = "ls_orders";
const key = () => new TextEncoder().encode(process.env.AUTH_SECRET || "dev-only-secret-change-me");

async function guestOrders(): Promise<string[]> {
  const raw = (await cookies()).get(GUEST_COOKIE)?.value;
  if (!raw) return [];
  try {
    const { payload } = await jwtVerify(raw, key());
    return Array.isArray(payload.n) ? (payload.n as unknown[]).filter((x): x is string => typeof x === "string") : [];
  } catch { return []; }
}
export async function grantGuestAccess(number: string) {
  const list = [number, ...(await guestOrders()).filter((n) => n !== number)].slice(0, 20);
  const token = await new SignJWT({ n: list }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("30d").sign(key());
  (await cookies()).set(GUEST_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 30 * 86400 });
}

export type OrderView = {
  number: string; status: string; paymentMethod: string; paymentStatus: string; createdAt: string;
  subtotal: number; discount: number; shipping: number; total: number; couponCode: string; note: string; trackingNote: string; carrier: string; trackingNumber: string; trackingUrl: string; eta: string | null; email: string; phone: string;
  address: { name: string; phone: string; line1: string; line2: string; city: string; state: string; pincode: string };
  items: { name: string; sku: string; price: number; qty: number; assetId: string | null; slug: string | null }[];
  events: { status: string; note: string; createdAt: string }[];
  canCancel: boolean;
};

const full = { items: { include: { product: { select: { slug: true } } } }, events: { orderBy: { createdAt: "asc" as const } } };
type FullOrder = Prisma.OrderGetPayload<{ include: typeof full }>;

export function toView(o: FullOrder): OrderView {
  const a = (o.address ?? {}) as Record<string, string>;
  return {
    number: o.number, status: o.status, paymentMethod: o.paymentMethod, paymentStatus: o.paymentStatus, createdAt: o.createdAt.toISOString(),
    subtotal: o.subtotal, discount: o.discount, shipping: o.shipping, total: o.total, couponCode: o.couponCode, note: o.note, trackingNote: o.trackingNote, carrier: o.carrier, trackingNumber: o.trackingNumber, trackingUrl: o.trackingUrl, eta: o.eta ? o.eta.toISOString() : null, email: o.email, phone: o.phone,
    address: { name: a.name ?? "", phone: a.phone ?? "", line1: a.line1 ?? "", line2: a.line2 ?? "", city: a.city ?? "", state: a.state ?? "", pincode: a.pincode ?? "" },
    items: o.items.map((i) => ({ name: i.name, sku: i.sku, price: i.price, qty: i.qty, assetId: i.assetId, slug: i.product?.slug ?? null })),
    events: o.events.map((e) => ({ status: e.status, note: e.note, createdAt: e.createdAt.toISOString() })),
    canCancel: o.status === "PLACED" || o.status === "CONFIRMED",
  };
}

/** The order if (and only if) this visitor may see it; otherwise null (the same answer for "missing" and "not yours"). */
export async function getAccessibleOrder(number: string, user: SessionUser | null) {
  const o = await db.order.findUnique({ where: { number: number.trim().toUpperCase() }, include: full });
  if (!o) return null;
  if (user && (user.role === "ADMIN" || o.userId === user.uid)) return o;
  if ((await guestOrders()).includes(o.number)) return o;
  return null;
}

/** Guest proves ownership with order number + email. */
export async function verifyOrderEmail(number: string, email: string): Promise<boolean> {
  const o = await db.order.findUnique({ where: { number: number.trim().toUpperCase() }, select: { number: true, email: true } });
  if (!o || o.email.toLowerCase() !== email.trim().toLowerCase()) return false;
  await grantGuestAccess(o.number);
  return true;
}

/* ---------------- stock + coupon helpers (all inside a transaction) ---------------- */
type Tx = Prisma.TransactionClient;

export async function restoreStock(tx: Tx, orderId: string, couponCode: string) {
  const items = await tx.orderItem.findMany({ where: { orderId } });
  for (const i of items) if (i.productId) await tx.product.updateMany({ where: { id: i.productId }, data: { stock: { increment: i.qty } } });
  if (couponCode) await tx.coupon.updateMany({ where: { code: couponCode, usedCount: { gt: 0 } }, data: { usedCount: { decrement: 1 } } });
}

const pad = (n: number) => String(n).padStart(2, "0");
function newNumber() {
  const d = new Date();
  return `LS-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${1000 + Math.floor(Math.random() * 9000)}`;
}

/* ---------------- place an order ---------------- */
/** Re-prices from the database, then in ONE transaction: reserves stock with conditional updates (never oversells; the update only succeeds
 * while enough stock remains and the price is still the one we quoted), counts the coupon use (race-safe against maxUses), and writes the order.
 * Stock rule: COD orders keep their stock from the moment they are placed. ONLINE orders hold stock for 30 minutes; the hold becomes permanent
 * only when the payment signature is verified (server/payments.ts), and is released on failure, cancel or expiry. */
export async function placeOrder(input: CheckoutInput, user: SessionUser | null, opts: { codEnabled: boolean; onlineEnabled: boolean }) {
  if (input.paymentMethod === "COD" && !opts.codEnabled) throw badRequest("Cash on Delivery is not available right now.", { paymentMethod: "Choose another payment method." });
  if (input.paymentMethod === "ONLINE" && !opts.onlineEnabled) throw badRequest("Online payment is not available right now.", { paymentMethod: "Choose Cash on Delivery." });

  const priced = await priceCart(input.lines, input.coupon);
  if (!priced.lines.length) throw badRequest("Your cart is empty.");
  if (!priced.ok) throw new HttpError(409, priced.problems[0] ?? "Some items in your cart changed.");
  if (input.coupon && priced.couponError) throw new HttpError(409, priced.couponError);

  for (let attempt = 0; attempt < 5; attempt++) {
    const number = newNumber();
    try {
      const order = await db.$transaction(async (tx) => {
        for (const l of priced.lines) {
          const r = await tx.product.updateMany({ where: { id: l.id, active: true, price: l.price, stock: { gte: l.qty } }, data: { stock: { decrement: l.qty } } });
          if (r.count !== 1) {
            const now = await tx.product.findUnique({ where: { id: l.id }, select: { stock: true, price: true, name: true } });
            if (now && now.price !== l.price) throw new HttpError(409, `The price of ${now.name} just changed. Please review your cart.`);
            throw new HttpError(409, now && now.stock > 0 ? `Only ${now.stock} of ${l.name} left.` : `${l.name} just went out of stock.`);
          }
        }
        if (priced.coupon) {
          const c = priced.coupon;
          const r = await tx.coupon.updateMany({ where: { id: c.id, active: true, ...(c.maxUses > 0 ? { usedCount: { lt: c.maxUses } } : {}) }, data: { usedCount: { increment: 1 } } });
          if (r.count !== 1) throw new HttpError(409, "This coupon has just been fully redeemed.");
        }
        return tx.order.create({
          data: {
            number, userId: user?.uid ?? null, email: input.email.toLowerCase(), phone: input.phone,
            paymentMethod: input.paymentMethod, paymentStatus: "PENDING",
            subtotal: priced.subtotal, discount: priced.discount, shipping: priced.shipping, total: priced.total, couponCode: priced.coupon?.code ?? "",
            address: input.address, note: input.note,
            items: { create: priced.lines.map((l) => ({ productId: l.id, name: l.name, sku: l.sku, price: l.price, qty: l.qty, assetId: l.image })) },
            events: { create: { status: "PLACED", note: input.paymentMethod === "COD" ? "Order placed. Pay on delivery." : "Order placed. Waiting for online payment." } },
          },
        });
      });
      if (user && input.saveAddress) {
        const a = input.address;
        const exists = await db.address.findFirst({ where: { userId: user.uid, line1: a.line1, pincode: a.pincode, name: a.name } });
        if (!exists) await db.address.create({ data: { ...a, userId: user.uid, isDefault: (await db.address.count({ where: { userId: user.uid } })) === 0 } }).catch(() => undefined);
      }
      if (!user) await grantGuestAccess(order.number);
      if (input.paymentMethod === "COD") void sendOrderPlacedEmail(order.id);
      return { id: order.id, number: order.number, total: order.total, paymentMethod: order.paymentMethod };
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") continue;   // order number clash: try another
      throw e;
    }
  }
  throw new HttpError(500, "Could not create the order. Please try again.");
}

/* ---------------- cancel ---------------- */
/** A shopper may cancel while the order is PLACED or CONFIRMED. Restores stock and the coupon use in the same transaction. */
export async function cancelOrder(orderId: string, note = "Cancelled by the customer.") {
  await db.$transaction(async (tx) => {
    const r = await tx.order.updateMany({ where: { id: orderId, status: { in: ["PLACED", "CONFIRMED"] } }, data: { status: "CANCELLED" } });
    if (r.count !== 1) throw new HttpError(409, "This order can no longer be cancelled. Please contact us for help.");
    const o = await tx.order.findUniqueOrThrow({ where: { id: orderId } });
    await restoreStock(tx, orderId, o.couponCode);
    const paid = o.paymentStatus === "PAID";
    await tx.orderEvent.create({ data: { orderId, status: "CANCELLED", note: paid ? `${note} Your online payment will be refunded.` : note } });
  });
  void sendOrderStatusEmail(orderId);
}

/** Online orders that were never paid within 30 minutes give their stock back. Called opportunistically. */
export async function releaseStaleOnlineOrders() {
  const stale = await db.order.findMany({ where: { paymentMethod: "ONLINE", paymentStatus: "PENDING", status: "PLACED", createdAt: { lt: new Date(Date.now() - 30 * 60_000) } }, select: { id: true }, take: 25 });
  for (const s of stale) await releaseUnpaid(s.id, "Payment was not completed in time.").catch(() => undefined);
}

/** Cancels an unpaid online order and releases its stock (only if it is still unpaid, so a verified payment is never undone). */
export async function releaseUnpaid(orderId: string, note: string) {
  await db.$transaction(async (tx) => {
    const r = await tx.order.updateMany({ where: { id: orderId, paymentMethod: "ONLINE", paymentStatus: "PENDING", status: "PLACED" }, data: { status: "CANCELLED", paymentStatus: "FAILED" } });
    if (r.count !== 1) return;
    const o = await tx.order.findUniqueOrThrow({ where: { id: orderId } });
    await restoreStock(tx, orderId, o.couponCode);
    await tx.orderEvent.create({ data: { orderId, status: "CANCELLED", note } });
  });
}
