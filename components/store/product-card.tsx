"use client";
import Link from "next/link";
import { Heart, ShoppingBag, Star } from "lucide-react";
import { useShop } from "@/components/providers";
import { cn, percentOff, rupees } from "@/lib/utils";
import type { ProductCardData } from "@/server/catalog";

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => <Star key={i} width={size} height={size} className={i <= Math.round(value) ? "fill-primary text-primary" : "text-line"} aria-hidden />)}
    </span>
  );
}

/** One product in a grid: picture, name, rating, price (with the old price and % off), wishlist heart and the gold "Add to Cart" button. */
export function ProductCard({ p, className }: { p: ProductCardData; className?: string }) {
  const { addToCart, toggleWish, inWish } = useShop();
  const off = percentOff(p.price, p.comparePrice);
  const out = p.stock <= 0;
  return (
    <article className={cn("group flex flex-col overflow-hidden rounded-2xl border border-line bg-bg transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-card", className)}>
      <div className="relative aspect-square overflow-hidden bg-soft">
        <Link href={`/product/${p.slug}`} aria-label={p.name} className="block h-full">
          {p.image ? <img src={`/api/images/${p.image}`} alt={p.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
            : <span className="flex h-full items-center justify-center text-4xl font-semibold text-muted/40" aria-hidden>{p.name.slice(0, 1)}</span>}
        </Link>
        {off > 0 && <span className="absolute left-3 top-3 rounded-full bg-dark px-2.5 py-1 text-[11px] font-semibold text-primary">{off}% OFF</span>}
        {p.bestSeller && off === 0 && <span className="absolute left-3 top-3 rounded-full bg-dark px-2.5 py-1 text-[11px] font-semibold text-primary">Best seller</span>}
        <button onClick={() => toggleWish(p.id)} aria-label={inWish(p.id) ? "Remove from wishlist" : "Save to wishlist"} aria-pressed={inWish(p.id)}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-bg/90 shadow-sm backdrop-blur transition-transform hover:scale-110">
          <Heart className={cn("h-[18px] w-[18px]", inWish(p.id) ? "fill-bad text-bad" : "text-ink")} />
        </button>
        {out && <span className="absolute inset-x-0 bottom-0 bg-dark/80 py-1.5 text-center text-xs font-medium text-on-dark">Out of stock</span>}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3.5">
        {p.brand && <p className="text-[11px] font-medium uppercase tracking-wider text-muted">{p.brand}</p>}
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug"><Link href={`/product/${p.slug}`} className="hover:text-brand-strong">{p.name}</Link></h3>
        {p.reviews > 0 && <div className="flex items-center gap-1.5 text-xs text-muted"><Stars value={p.rating} size={13} /><span>{p.rating.toFixed(1)} ({p.reviews})</span></div>}
        <div className="mt-auto flex items-baseline gap-2 pt-1">
          <span className="text-base font-bold">{rupees(p.price)}</span>
          {p.comparePrice && p.comparePrice > p.price && <span className="text-xs text-muted line-through">{rupees(p.comparePrice)}</span>}
        </div>
        <button onClick={() => addToCart(p.id, 1, p.name)} disabled={out}
          className="mt-1 inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-on-primary transition-all hover:brightness-95 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50">
          <ShoppingBag className="h-4 w-4" aria-hidden />{out ? "Sold out" : "Add to Cart"}
        </button>
      </div>
    </article>
  );
}

export function ProductGrid({ items, className }: { items: ProductCardData[]; className?: string }) {
  return <div className={cn("grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4", className)}>{items.map((p) => <ProductCard key={p.id} p={p} />)}</div>;
}
