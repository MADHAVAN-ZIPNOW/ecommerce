import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronLeft, ChevronRight, SearchX } from "lucide-react";
import { getSettings } from "@/lib/settings";
import { listCategories, listProducts, type ListQuery } from "@/server/catalog";
import { ProductGrid } from "@/components/store/product-card";
import { ShopShell } from "@/features/catalog/shop-shell";

export const dynamic = "force-dynamic";
type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const SORTS = ["new", "popular", "price-asc", "price-desc", "rating"];
const int = (v: string) => { const n = parseInt(v, 10); return Number.isFinite(n) && n > 0 ? n : undefined; };

function parse(sp: Record<string, string | string[] | undefined>): ListQuery {
  const sort = one(sp.sort);
  return { search: one(sp.q).trim().slice(0, 100) || undefined, category: one(sp.category) || undefined, sort: SORTS.includes(sort) ? (sort as ListQuery["sort"]) : "new", min: int(one(sp.min)), max: int(one(sp.max)), inStock: one(sp.inStock) === "1", page: int(one(sp.page)) ?? 1, size: 12 };
}

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const [sp, s, cats] = await Promise.all([searchParams, getSettings(), listCategories(true)]);
  const q = parse(sp);
  const cat = cats.find((c) => c.slug === q.category);
  const title = q.search ? `Search results for “${q.search}”` : cat ? cat.name : "Shop all products";
  return { title, description: `Browse ${cat ? cat.name : "our products"} at ${s["store.name"]}. ${s["store.tagline"] ?? ""}`.trim(), alternates: { canonical: "/shop" } };
}

async function Results({ q }: { q: ListQuery }) {
  const r = await listProducts(q);
  const pages = Math.max(1, Math.ceil(r.total / r.size));
  const href = (p: number) => {
    const u = new URLSearchParams();
    if (q.search) u.set("q", q.search);
    if (q.category) u.set("category", q.category);
    if (q.sort && q.sort !== "new") u.set("sort", q.sort);
    if (q.min) u.set("min", String(q.min));
    if (q.max) u.set("max", String(q.max));
    if (q.inStock) u.set("inStock", "1");
    if (p > 1) u.set("page", String(p));
    const s = u.toString();
    return s ? `/shop?${s}` : "/shop";
  };
  if (r.items.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-dashed border-line bg-soft px-6 py-16 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-dark text-primary"><SearchX className="h-6 w-6" aria-hidden /></span>
        <h2 className="mt-4 text-lg font-semibold">No products found</h2>
        <p className="mt-1 max-w-sm text-sm text-muted">Try a different search or remove some filters.</p>
        <Link href="/shop" className="mt-5 inline-flex h-11 items-center rounded-lg bg-primary px-6 text-sm font-semibold text-on-primary">Clear filters</Link>
      </div>
    );
  }
  const btn = "inline-flex h-10 items-center gap-1 rounded-lg border border-line px-4 text-sm font-medium";
  return (
    <>
      <ProductGrid items={r.items} className="lg:grid-cols-3" />
      <nav aria-label="Pagination" className="mt-8 flex items-center justify-between gap-3">
        {r.page > 1 ? <Link href={href(r.page - 1)} rel="prev" className={`${btn} hover:border-ink`}><ChevronLeft className="h-4 w-4" aria-hidden />Previous</Link> : <span className={`${btn} opacity-40`} aria-disabled="true"><ChevronLeft className="h-4 w-4" aria-hidden />Previous</span>}
        <span className="text-sm text-muted">Page {r.page} of {pages}</span>
        {r.page < pages ? <Link href={href(r.page + 1)} rel="next" className={`${btn} hover:border-ink`}>Next<ChevronRight className="h-4 w-4" aria-hidden /></Link> : <span className={`${btn} opacity-40`} aria-disabled="true">Next<ChevronRight className="h-4 w-4" aria-hidden /></span>}
      </nav>
    </>
  );
}

function Skeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3" aria-busy="true" aria-label="Loading products">
      {Array.from({ length: 6 }).map((_, i) => <div key={i} className="overflow-hidden rounded-2xl border border-line"><div className="skeleton aspect-square rounded-none" /><div className="space-y-2 p-3.5"><div className="skeleton h-3 w-1/3" /><div className="skeleton h-4 w-4/5" /><div className="skeleton h-5 w-1/2" /><div className="skeleton h-10 w-full" /></div></div>)}
    </div>
  );
}

export default async function ShopPage({ searchParams }: { searchParams: SP }) {
  const q = parse(await searchParams);
  const [cats, count] = await Promise.all([listCategories(), listProducts({ ...q, size: 1, page: 1 })]);
  const cat = cats.find((c) => c.slug === q.category);
  const title = q.search ? "Search results" : cat ? cat.name : "Shop";
  return (
    <ShopShell categories={cats.map((c) => ({ name: c.name, slug: c.slug, count: c.count }))} total={count.total} title={title}>
      <Suspense key={JSON.stringify(q)} fallback={<Skeleton />}><Results q={q} /></Suspense>
    </ShopShell>
  );
}
