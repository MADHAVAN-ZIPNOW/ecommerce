import type { Metadata } from "next";
import Link from "next/link";
import { Tag } from "lucide-react";
import { db } from "@/lib/db";
import { percentOff } from "@/lib/utils";
import { listProducts } from "@/server/catalog";
import { ProductGrid } from "@/components/store/product-card";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Offers", description: "Discounted products and coupon codes." };

export default async function OffersPage() {
  const now = new Date();
  const [cands, coupons] = await Promise.all([
    db.product.findMany({ where: { active: true, comparePrice: { not: null } }, select: { id: true, price: true, comparePrice: true } }),
    db.coupon.findMany({ where: { active: true, note: { not: "" }, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] }, orderBy: { code: "asc" } }),
  ]);
  const ranked = cands.map((c) => ({ id: c.id, off: percentOff(c.price, c.comparePrice) })).filter((c) => c.off > 0).sort((a, b) => b.off - a.off).slice(0, 48);
  const off = new Map(ranked.map((r) => [r.id, r.off]));
  const list = ranked.length ? await listProducts({ ids: ranked.map((r) => r.id), size: 60 }) : { items: [] };
  const items = list.items.sort((a, b) => (off.get(b.id) ?? 0) - (off.get(a.id) ?? 0));
  const live = coupons.filter((c) => c.note.trim() && (c.maxUses === 0 || c.usedCount < c.maxUses));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Offers</h1>
      <p className="mt-1 text-sm text-muted">The best deals right now, biggest savings first.</p>

      {live.length > 0 && (
        <section className="mt-8" aria-labelledby="codes">
          <h2 id="codes" className="mb-4 text-lg font-semibold">Coupon codes</h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {live.map((c) => (
              <li key={c.id} className="flex items-start gap-3 rounded-2xl bg-dark p-4 text-on-dark">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary"><Tag className="h-5 w-5" aria-hidden /></span>
                <p className="text-sm">Use code <b className="rounded bg-on-dark/10 px-1.5 py-0.5 font-mono tracking-wider text-primary">{c.code}</b>: {c.note}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-10" aria-labelledby="deals">
        <h2 id="deals" className="mb-4 text-lg font-semibold">Discounted products</h2>
        {items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-soft px-6 py-16 text-center">
            <h3 className="text-lg font-semibold">No offers right now</h3>
            <p className="mt-1 text-sm text-muted">Discounted products will show up here. Please check back soon.</p>
            <Link href="/shop" className="mt-5 inline-flex h-11 items-center rounded-lg bg-primary px-6 text-sm font-semibold text-on-primary">Browse the shop</Link>
          </div>
        ) : <ProductGrid items={items} />}
      </section>
    </div>
  );
}
