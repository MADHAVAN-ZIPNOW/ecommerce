import Link from "next/link";
import { ArrowRight, Headphones, PackageCheck, RotateCcw, ShieldCheck, Sparkles, Tag } from "lucide-react";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { listCategories, listProducts } from "@/server/catalog";
import { Hero } from "@/components/store/hero";
import { ProductGrid, Stars } from "@/components/store/product-card";

export const dynamic = "force-dynamic";

const TRUST = [
  { icon: ShieldCheck, title: "Secure Payments", text: "100% safe and secure" },
  { icon: RotateCcw, title: "Easy Returns", text: "Hassle free returns" },
  { icon: PackageCheck, title: "Fast Delivery", text: "Within 3 to 7 days" },
  { icon: Headphones, title: "Customer Support", text: "We are here to help" },
];

/** The home page is a slideshow: each `page` below is one full screen (the Previous / Next buttons at the bottom move between them). */
export default async function Home() {
  const [s, user, categories, banners, best, fresh, reviews] = await Promise.all([
    getSettings(), getSession(), listCategories(),
    db.banner.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    listProducts({ bestSeller: true, size: 8, sort: "popular" }),
    listProducts({ size: 8, sort: "new" }),
    db.review.findMany({ where: { approved: true, rating: { gte: 4 }, comment: { not: "" } }, orderBy: { createdAt: "desc" }, take: 3, include: { user: { select: { name: true } }, product: { select: { name: true, slug: true } } } }),
  ]);
  const hero = banners.filter((b) => b.kind === "hero").map((b) => ({ id: b.id, title: b.title, subtitle: b.subtitle, cta: b.cta, href: b.href, assetId: b.assetId }));
  const offer = banners.find((b) => b.kind === "offer");
  const bestItems = best.items.length ? best.items : fresh.items;       // until something is marked "best seller", show the newest products
  const empty = fresh.total === 0;
  const showFresh = best.items.length > 0 && fresh.items.length > 0;

  return (
    <>
      {/* page 1: the banner and the categories */}
      <div className="page justify-start">
        <Hero slides={hero} fallbackTitle={s["store.tagline"] ?? ""} fallbackSubtitle={`Welcome to ${s["store.name"]}.`} />
        {categories.length > 0 && (
          <section className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6" aria-labelledby="cats">
            <h2 id="cats" className="sr-only">{s["home.categoriesTitle"]}</h2>
            <ul className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-6 sm:overflow-visible sm:px-0 md:grid-cols-5">
              {categories.slice(0, 10).map((c) => (
                <li key={c.id} className="w-24 shrink-0 sm:w-auto">
                  <Link href={`/shop?category=${c.slug}`} className="group flex flex-col items-center gap-2 text-center">
                    <span className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-dark text-primary ring-2 ring-primary ring-offset-2 ring-offset-bg transition-all group-hover:scale-105 sm:h-20 sm:w-20">
                      {c.imageId ? <img src={`/api/images/${c.imageId}`} alt="" className="h-full w-full object-cover" loading="lazy" /> : <Sparkles className="h-7 w-7" aria-hidden />}
                    </span>
                    <span className="text-sm font-semibold">{c.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {/* page 2: best sellers */}
      <div className="page">
        <section className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6" aria-labelledby="best">
          <div className="mb-5 flex items-end justify-between">
            <h2 id="best" className="flex items-center gap-3 text-2xl font-bold tracking-tight"><span className="h-6 w-1.5 rounded-full bg-primary" aria-hidden />{s["home.bestSellersTitle"]}</h2>
            {!empty && <Link href="/shop" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-strong hover:underline">View All<ArrowRight className="h-4 w-4" /></Link>}
          </div>
          {empty ? (
            <div className="rounded-2xl border border-dashed border-line bg-soft px-6 py-16 text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-dark text-primary"><Sparkles className="h-6 w-6" /></span>
              <h3 className="mt-4 text-lg font-semibold">Our collection is on its way</h3>
              <p className="mx-auto mt-1 max-w-md text-sm text-muted">New products will appear here soon. Please check back shortly.</p>
              {user?.role === "ADMIN" && <Link href="/admin/products" className="mt-5 inline-flex h-11 items-center rounded-lg bg-primary px-6 text-sm font-semibold text-on-primary">Add your first product</Link>}
            </div>
          ) : <ProductGrid items={bestItems.slice(0, 8)} className="[&>*:nth-child(n+5)]:hidden" />}
        </section>
      </div>

      {/* page 3: the offer, and the newest arrivals */}
      {offer && (
        <div className="page">
          {(true) && (
            <section className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6" aria-label="Offer">
              <div className="relative overflow-hidden rounded-2xl border border-primary/40 bg-dark text-on-dark shadow-[0_0_60px_-20px_var(--primary)]">
                <div className="relative z-10 flex flex-col items-start gap-3 p-7 sm:p-10 md:max-w-[60%]">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-primary"><Tag className="h-3.5 w-3.5" />Limited Time Offer</span>
                  <h2 className="text-3xl font-bold tracking-tight text-primary sm:text-4xl">{offer.title}</h2>
                  {offer.subtitle && <p className="text-on-dark/75">{offer.subtitle}</p>}
                  <Link href={offer.href} className="mt-2 inline-flex h-11 items-center rounded-lg bg-primary px-6 text-sm font-semibold text-on-primary hover:brightness-95">{offer.cta}</Link>
                </div>
                {offer.assetId && <img src={`/api/images/${offer.assetId}`} alt="" className="absolute bottom-0 right-4 hidden h-full max-h-64 object-contain md:block" />}
              </div>
            </section>
          )}
        </div>
      )}
      {showFresh && (
        <div className="page">
          {(true) && (
            <section className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6" aria-labelledby="new">
              <div className="mb-4 flex items-end justify-between"><h2 id="new" className="flex items-center gap-3 text-2xl font-bold tracking-tight"><span className="h-6 w-1.5 rounded-full bg-primary" aria-hidden />New Arrivals</h2><Link href="/shop?sort=new" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-strong hover:underline">View All<ArrowRight className="h-4 w-4" /></Link></div>
              <ProductGrid items={fresh.items.slice(0, 4)} />
            </section>
          )}
        </div>
      )}

      {/* page 4: why shop with us, and what customers say */}
      <div className="page">
        <section className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6" aria-label="Why shop with us">
          <ul className="grid grid-cols-2 gap-4 rounded-2xl border border-line bg-bg p-5 md:grid-cols-4">
            {TRUST.map((t) => (
              <li key={t.title} className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-dark text-primary"><t.icon className="h-5 w-5" aria-hidden /></span>
                <span><span className="block text-sm font-semibold">{t.title}</span><span className="block text-xs text-muted">{t.text}</span></span>
              </li>
            ))}
          </ul>
        </section>
        {reviews.length > 0 && (
          <section className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6" aria-labelledby="say">
            <h2 id="say" className="mb-4 flex items-center gap-3 text-2xl font-bold tracking-tight"><span className="h-6 w-1.5 rounded-full bg-primary" aria-hidden />What Our Customers Say</h2>
            <div className="grid gap-4 md:grid-cols-3 max-md:[&>*:nth-child(n+3)]:hidden">
              {reviews.map((r) => (
                <figure key={r.id} className="rounded-2xl border border-line bg-bg p-5">
                  <Stars value={r.rating} />
                  <blockquote className="mt-3 text-sm leading-relaxed text-ink/90">“{r.comment}”</blockquote>
                  <figcaption className="mt-4 flex items-center gap-3 text-sm"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-dark font-semibold text-primary">{r.user.name.slice(0, 1)}</span><span><b className="block">{r.user.name}</b><Link href={`/product/${r.product.slug}`} className="text-xs text-muted hover:underline">on {r.product.name}</Link></span></figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
