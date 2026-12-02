"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { Heart, Minus, Plus, Share2, ShoppingBag, Zap } from "lucide-react";
import { toast } from "sonner";
import { useShop } from "@/components/providers";
import { cn, rupees } from "@/lib/utils";

type P = { id: string; name: string; slug: string; stock: number; price: number; comparePrice: number | null };

/** Quantity, Add to Cart, Buy Now, wishlist and share. On phones a sticky Add to Cart bar sits above the bottom tab bar. */
export function ProductBuy({ p }: { p: P }) {
  const { addToCart, toggleWish, inWish } = useShop();
  const router = useRouter();
  const out = p.stock <= 0;
  const max = Math.max(1, Math.min(20, p.stock));
  const [qty, setQty] = React.useState(1);
  const wished = inWish(p.id);

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) { await navigator.share({ title: p.name, url }); return; }
      await navigator.clipboard.writeText(url);
      toast.success("Link copied");
    } catch (e) {
      if ((e as Error).name !== "AbortError") toast.error("Could not share. Please copy the address from your browser.");
    }
  };

  return (
    <>
      <div className="space-y-4">
        {!out && (
          <div className="flex items-center gap-4">
            <span id="qty-label" className="text-sm font-medium">Quantity</span>
            <div role="group" aria-labelledby="qty-label" className="inline-flex items-center rounded-lg border border-line">
              <button type="button" aria-label="Decrease quantity" disabled={qty <= 1} onClick={() => setQty((q) => Math.max(1, q - 1))} className="flex h-11 w-11 items-center justify-center disabled:opacity-40"><Minus className="h-4 w-4" /></button>
              <output aria-live="polite" className="w-10 text-center text-sm font-semibold">{qty}</output>
              <button type="button" aria-label="Increase quantity" disabled={qty >= max} onClick={() => setQty((q) => Math.min(max, q + 1))} className="flex h-11 w-11 items-center justify-center disabled:opacity-40"><Plus className="h-4 w-4" /></button>
            </div>
          </div>
        )}
        <div className="flex flex-wrap gap-3">
          <button type="button" disabled={out} onClick={() => addToCart(p.id, qty, p.name)} className="inline-flex h-12 min-w-40 flex-1 items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-on-primary transition-all hover:brightness-95 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"><ShoppingBag className="h-4 w-4" aria-hidden />{out ? "Out of stock" : "Add to Cart"}</button>
          <button type="button" disabled={out} onClick={() => { addToCart(p.id, qty, p.name); router.push("/checkout"); }} className="inline-flex h-12 min-w-40 flex-1 items-center justify-center gap-2 rounded-lg bg-dark text-sm font-semibold text-on-dark transition-all hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"><Zap className="h-4 w-4 text-primary" aria-hidden />Buy Now</button>
          <button type="button" onClick={() => toggleWish(p.id)} aria-pressed={wished} aria-label={wished ? "Remove from wishlist" : "Save to wishlist"} className="flex h-12 w-12 items-center justify-center rounded-lg border border-line hover:border-ink"><Heart className={cn("h-5 w-5", wished && "fill-bad text-bad")} /></button>
          <button type="button" onClick={share} aria-label="Share this product" className="flex h-12 w-12 items-center justify-center rounded-lg border border-line hover:border-ink"><Share2 className="h-5 w-5" /></button>
        </div>
      </div>

      {!out && (
        <div className="fixed inset-x-0 bottom-[7.5rem] z-30 flex items-center gap-3 border-t border-line bg-bg px-4 py-2.5 md:hidden">
          <div className="min-w-0"><p className="truncate text-[11px] text-muted">{p.name}</p><p className="text-base font-bold">{rupees(p.price)}</p></div>
          <button type="button" onClick={() => addToCart(p.id, qty, p.name)} className="ml-auto inline-flex h-11 shrink-0 items-center gap-2 rounded-lg bg-primary px-6 text-sm font-semibold text-on-primary active:scale-[0.98]"><ShoppingBag className="h-4 w-4" aria-hidden />Add to Cart</button>
        </div>
      )}
    </>
  );
}
