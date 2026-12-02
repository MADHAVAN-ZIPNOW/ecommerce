"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Heart, ShoppingBag, X } from "lucide-react";
import { useShop } from "@/components/providers";
import { Stars } from "@/components/store/product-card";
import { EmptyState, ErrorState } from "@/components/ui";
import { api } from "@/lib/client";
import { percentOff, rupees } from "@/lib/utils";
import type { ProductCardData } from "@/server/catalog";

export function WishlistView() {
  const { wishlist, ready, toggleWish, addToCart } = useShop();
  const key = wishlist.join(",");
  const q = useQuery({ queryKey: ["wishlist", key], queryFn: () => api.get<{ items: ProductCardData[] }>(`/api/store/products?ids=${encodeURIComponent(key)}`), enabled: ready && wishlist.length > 0, placeholderData: (prev) => prev });

  if (!ready || (q.isPending && wishlist.length > 0)) {
    return <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4" aria-busy="true" aria-label="Loading your wishlist">{[0, 1, 2, 3].map((i) => <div key={i} className="overflow-hidden rounded-2xl border border-line"><div className="skeleton aspect-square rounded-none" /><div className="space-y-2 p-3.5"><div className="skeleton h-4 w-4/5" /><div className="skeleton h-5 w-1/2" /><div className="skeleton h-10" /></div></div>)}</div>;
  }
  const empty = (
    <EmptyState icon={<Heart className="h-6 w-6" />} title="Your wishlist is empty" text="Tap the heart on any product to save it here for later." action={<Link href="/shop" className="inline-flex h-11 items-center rounded-lg bg-primary px-6 text-sm font-semibold text-on-primary">Explore the shop</Link>} />
  );
  if (wishlist.length === 0) return empty;
  if (q.isError) return <ErrorState message="We could not load your wishlist." onRetry={() => q.refetch()} />;
  const items = (q.data?.items ?? []).filter((p) => wishlist.includes(p.id));
  if (items.length === 0) return empty;

  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
      {items.map((p) => {
        const off = percentOff(p.price, p.comparePrice);
        const out = p.stock <= 0;
        return (
          <li key={p.id} className="relative flex flex-col overflow-hidden rounded-2xl border border-line bg-bg">
            <Link href={`/product/${p.slug}`} aria-label={p.name} className="relative block aspect-square bg-soft">
              {p.image ? <img src={`/api/images/${p.image}`} alt={p.name} loading="lazy" className="h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center text-4xl font-semibold text-muted/40" aria-hidden>{p.name.slice(0, 1)}</span>}
              {off > 0 && <span className="absolute left-3 top-3 rounded-full bg-dark px-2.5 py-1 text-[11px] font-semibold text-primary">{off}% OFF</span>}
              {out && <span className="absolute inset-x-0 bottom-0 bg-dark/80 py-1.5 text-center text-xs font-medium text-on-dark">Out of stock</span>}
            </Link>
            <button onClick={() => toggleWish(p.id)} aria-label={`Remove ${p.name} from wishlist`} className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-bg/90 shadow-sm hover:scale-110"><X className="h-4 w-4" /></button>
            <div className="flex flex-1 flex-col gap-1.5 p-3.5">
              {p.brand && <p className="text-[11px] font-medium uppercase tracking-wider text-muted">{p.brand}</p>}
              <h3 className="line-clamp-2 text-sm font-semibold leading-snug"><Link href={`/product/${p.slug}`} className="hover:text-brand-strong">{p.name}</Link></h3>
              {p.reviews > 0 && <div className="flex items-center gap-1.5 text-xs text-muted"><Stars value={p.rating} size={13} />({p.reviews})</div>}
              <div className="mt-auto flex items-baseline gap-2 pt-1"><span className="font-bold">{rupees(p.price)}</span>{p.comparePrice && p.comparePrice > p.price && <span className="text-xs text-muted line-through">{rupees(p.comparePrice)}</span>}</div>
              <button disabled={out} onClick={() => { addToCart(p.id, 1, p.name); toggleWish(p.id); }} className="mt-1 inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-on-primary hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"><ShoppingBag className="h-4 w-4" aria-hidden />{out ? "Sold out" : "Move to cart"}</button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
