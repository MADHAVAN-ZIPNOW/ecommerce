import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { RotateCcw, Truck } from "lucide-react";
import { getSession } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { percentOff, rupees } from "@/lib/utils";
import { getProduct, listProducts } from "@/server/catalog";
import { getReviews } from "@/server/reviews";
import { ProductGrid, Stars } from "@/components/store/product-card";
import { ProductGallery } from "@/features/catalog/product-gallery";
import { ProductBuy } from "@/features/catalog/product-buy";
import { ProductTabs } from "@/features/catalog/product-tabs";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

async function origin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  return `${h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")}://${host}`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [p, s] = await Promise.all([getProduct(slug), getSettings()]);
  if (!p) return { title: "Product not found" };
  const desc = (p.description.replace(/\s+/g, " ").trim() || `${p.name} at ${s["store.name"]}`).slice(0, 160);
  const img = p.images[0] ? [{ url: `${await origin()}/api/images/${p.images[0]}`, alt: p.name }] : undefined;
  return { title: p.name, description: desc, openGraph: { title: p.name, description: desc, type: "website", images: img }, twitter: { card: img ? "summary_large_image" : "summary", title: p.name, description: desc } };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const p = await getProduct(slug);
  if (!p) notFound();
  const [s, user, related, base] = await Promise.all([getSettings(), getSession(), listProducts({ category: p.categorySlug, exclude: p.id, size: 4, sort: "popular" }), origin()]);
  const reviews = await getReviews(p.id, user?.uid);
  const off = percentOff(p.price, p.comparePrice);
  const freeAbove = parseInt(s["shipping.freeAbove"] ?? "0", 10) || 0;
  const fee = parseInt(s["shipping.fee"] ?? "0", 10) || 0;
  const days = parseInt(s["returns.days"] ?? "0", 10) || 0;

  const ld = {
    "@context": "https://schema.org", "@type": "Product", name: p.name, sku: p.sku, description: p.description || undefined,
    image: p.images.map((i) => `${base}/api/images/${i}`), brand: p.brand ? { "@type": "Brand", name: p.brand } : undefined,
    offers: { "@type": "Offer", url: `${base}/product/${p.slug}`, priceCurrency: "INR", price: (p.price / 100).toFixed(2), availability: p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock" },
    aggregateRating: reviews.summary.count > 0 ? { "@type": "AggregateRating", ratingValue: reviews.summary.avg, reviewCount: reviews.summary.count } : undefined,
  };
  const json = JSON.stringify(ld).replace(/</g, "\\u003c");

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 pb-24 sm:px-6 sm:py-10 md:pb-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
      <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
        <Link href="/" className="hover:text-ink">Home</Link><span aria-hidden>/</span>
        <Link href={`/shop?category=${encodeURIComponent(p.categorySlug)}`} className="hover:text-ink">{p.category}</Link><span aria-hidden>/</span>
        <span className="truncate text-ink" aria-current="page">{p.name}</span>
      </nav>

      <div className="grid gap-8 md:grid-cols-2 lg:gap-12">
        <ProductGallery images={p.images} name={p.name} />
        <div className="space-y-5">
          {p.brand && <p className="text-xs font-semibold uppercase tracking-widest text-brand-strong">{p.brand}</p>}
          <h1 className="text-2xl font-bold leading-tight tracking-tight sm:text-3xl">{p.name}</h1>
          {reviews.summary.count > 0 ? (
            <a href="#details" className="inline-flex items-center gap-2 text-sm"><Stars value={reviews.summary.avg} size={16} /><span className="font-medium">{reviews.summary.avg.toFixed(1)}</span><span className="text-muted">({reviews.summary.count} {reviews.summary.count === 1 ? "review" : "reviews"})</span></a>
          ) : <p className="text-sm text-muted">No reviews yet</p>}
          <div className="flex flex-wrap items-baseline gap-3">
            <span className="text-3xl font-bold">{rupees(p.price)}</span>
            {p.comparePrice && p.comparePrice > p.price && <span className="text-lg text-muted line-through">{rupees(p.comparePrice)}</span>}
            {off > 0 && <span className="rounded-full bg-dark px-2.5 py-1 text-xs font-semibold text-primary">{off}% OFF</span>}
          </div>
          <p className="text-xs text-muted">Inclusive of all taxes</p>
          <p className="text-sm font-semibold" role="status">
            {p.stock <= 0 ? <span className="text-bad">Out of stock</span> : p.stock < 5 ? <span className="text-warn">Only {p.stock} left</span> : <span className="text-ok">In stock</span>}
          </p>
          <ProductBuy p={{ id: p.id, name: p.name, slug: p.slug, stock: p.stock, price: p.price, comparePrice: p.comparePrice }} />
          <ul className="space-y-3 rounded-2xl bg-soft p-4 text-sm">
            <li className="flex items-start gap-3"><Truck className="mt-0.5 h-5 w-5 shrink-0 text-brand-strong" aria-hidden /><span><b>Delivery.</b> {freeAbove > 0 ? `Free delivery above ${rupees(freeAbove)}.` : "Free delivery on every order."}{fee > 0 && freeAbove > 0 && ` Otherwise a ${rupees(fee)} delivery fee applies.`}</span></li>
            {days > 0 && <li className="flex items-start gap-3"><RotateCcw className="mt-0.5 h-5 w-5 shrink-0 text-brand-strong" aria-hidden /><span><b>Returns.</b> Easy returns within {days} {days === 1 ? "day" : "days"} of delivery.</span></li>}
          </ul>
          {p.sku && <p className="text-xs text-muted">SKU: {p.sku}</p>}
        </div>
      </div>

      <div className="mt-12"><ProductTabs productId={p.id} description={p.description} specs={p.specs} initial={reviews} /></div>

      {related.items.length > 0 && (
        <section className="mt-14" aria-labelledby="rel">
          <h2 id="rel" className="mb-5 text-2xl font-bold tracking-tight">You may also like</h2>
          <ProductGrid items={related.items} />
        </section>
      )}
    </div>
  );
}
