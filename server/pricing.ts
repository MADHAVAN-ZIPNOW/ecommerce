import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { rupees } from "@/lib/utils";

/** The server is the only authority on prices. Everything here reads the DATABASE; the browser only says which products and how many. */
export type InLine = { id: string; qty: number };
export type PricedLine = {
  id: string; slug: string; name: string; sku: string; brand: string; price: number; comparePrice: number | null; qty: number; stock: number;
  image: string | null; lineTotal: number; error?: string;
};
export type AppliedCoupon = { id: string; code: string; type: "PERCENT" | "FLAT"; value: number; maxUses: number; label: string };
export type Priced = {
  lines: PricedLine[]; subtotal: number; discount: number; shipping: number; total: number; count: number;
  coupon: AppliedCoupon | null; couponError?: string; freeAbove: number; fee: number; problems: string[]; ok: boolean;
};

export async function evaluateCoupon(rawCode: string, subtotal: number): Promise<{ coupon: AppliedCoupon; discount: number } | { error: string }> {
  const code = rawCode.trim().toUpperCase();
  if (!code) return { error: "Enter a coupon code." };
  const c = await db.coupon.findFirst({ where: { code: { equals: code, mode: "insensitive" } } });
  if (!c || !c.active) return { error: "That coupon code is not valid." };
  if (c.expiresAt && c.expiresAt.getTime() < Date.now()) return { error: "This coupon has expired." };
  if (c.maxUses > 0 && c.usedCount >= c.maxUses) return { error: "This coupon has been fully redeemed." };
  if (subtotal <= 0) return { error: "Add items to your cart before using a coupon." };
  if (subtotal < c.minOrder) return { error: `Add ${rupees(c.minOrder - subtotal)} more to use this coupon (minimum order ${rupees(c.minOrder)}).` };
  const raw = c.type === "PERCENT" ? Math.floor((subtotal * Math.min(100, Math.max(0, c.value))) / 100) : c.value;
  const discount = Math.max(0, Math.min(raw, subtotal));        // never more than the subtotal
  const label = c.type === "PERCENT" ? `${c.value}% off` : `${rupees(c.value)} off`;
  return { coupon: { id: c.id, code: c.code, type: c.type, value: c.value, maxUses: c.maxUses, label }, discount };
}

export async function priceCart(input: InLine[], couponCode = ""): Promise<Priced> {
  const s = await getSettings();
  const fee = Math.max(0, parseInt(s["shipping.fee"] ?? "0", 10) || 0);
  const freeAbove = Math.max(0, parseInt(s["shipping.freeAbove"] ?? "0", 10) || 0);

  // merge duplicate lines and keep the order the shopper added them in
  const merged = new Map<string, number>();
  for (const l of input.slice(0, 50)) {
    if (!l || typeof l.id !== "string" || !Number.isFinite(l.qty)) continue;
    merged.set(l.id, (merged.get(l.id) ?? 0) + Math.floor(l.qty));
  }
  const ids = [...merged.keys()];
  const rows = ids.length ? await db.product.findMany({ where: { id: { in: ids } }, include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } } }) : [];
  const byId = new Map(rows.map((p) => [p.id, p]));

  const lines: PricedLine[] = [];
  const problems: string[] = [];
  for (const [id, qty] of merged) {
    const p = byId.get(id);
    if (!p || !p.active) {
      const m = p ? `${p.name} is no longer available.` : "An item in your cart is no longer available.";
      lines.push({ id, slug: p?.slug ?? "", name: p?.name ?? "Unavailable item", sku: p?.sku ?? "", brand: p?.brand ?? "", price: 0, comparePrice: null, qty, stock: 0, image: p?.images[0]?.assetId ?? null, lineTotal: 0, error: m });
      problems.push(m);
      continue;
    }
    let error: string | undefined;
    if (qty < 1) error = `Choose at least 1 of ${p.name}.`;
    else if (qty > 20) error = `You can order up to 20 of ${p.name}.`;
    else if (p.stock <= 0) error = `${p.name} is out of stock.`;
    else if (qty > p.stock) error = `Only ${p.stock} of ${p.name} left.`;
    if (error) problems.push(error);
    lines.push({ id, slug: p.slug, name: p.name, sku: p.sku, brand: p.brand, price: p.price, comparePrice: p.comparePrice, qty, stock: p.stock, image: p.images[0]?.assetId ?? null, lineTotal: error ? 0 : p.price * qty, error });
  }

  const subtotal = lines.reduce((n, l) => n + l.lineTotal, 0);
  let discount = 0;
  let coupon: AppliedCoupon | null = null;
  let couponError: string | undefined;
  if (couponCode.trim()) {
    const r = await evaluateCoupon(couponCode, subtotal);
    if ("error" in r) couponError = r.error;
    else { coupon = r.coupon; discount = r.discount; }
  }
  const after = subtotal - discount;
  const shipping = lines.length === 0 || after >= freeAbove ? 0 : fee;
  return { lines, subtotal, discount, shipping, total: after + shipping, count: lines.reduce((n, l) => n + (l.error ? 0 : l.qty), 0), coupon, couponError, freeAbove, fee, problems, ok: lines.length > 0 && problems.length === 0 };
}
