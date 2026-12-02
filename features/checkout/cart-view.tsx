"use client";
import * as React from "react";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Tag, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button, EmptyState, ErrorState, Input, Skeleton } from "@/components/ui";
import { useShop } from "@/components/providers";
import { api, ApiError } from "@/lib/client";
import { rupees } from "@/lib/utils";
import type { Priced } from "@/server/pricing";
import { useCartPricing } from "./use-cart";
import { FreeShipBar, Totals } from "./summary";

export function CartView() {
  const { setQty, removeFromCart } = useShop();
  const { cart, ready, coupon, setCoupon, priced, loading, error, refetch } = useCartPricing();
  const [code, setCode] = React.useState("");
  const [codeErr, setCodeErr] = React.useState("");
  const [applying, setApplying] = React.useState(false);

  async function apply(e: React.FormEvent) {
    e.preventDefault();
    setCodeErr("");
    if (!code.trim()) return setCodeErr("Enter a coupon code.");
    setApplying(true);
    try {
      const r = await api.post<Priced>("/api/store/coupon", { code, lines: cart.map((l) => ({ id: l.id, qty: l.qty })) });
      setCoupon(r.coupon?.code ?? code.trim());
      setCode("");
      toast.success(`Coupon applied: ${r.coupon?.label ?? ""}`);
    } catch (err) { setCodeErr(err instanceof ApiError ? err.message : "Could not apply the coupon."); }
    finally { setApplying(false); }
  }

  if (!ready || (cart.length > 0 && loading && !priced)) {
    return <div className="mx-auto max-w-5xl space-y-3 px-4 py-8 sm:px-6"><Skeleton className="h-8 w-40" />{[0, 1, 2].map((i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}</div>;
  }
  if (cart.length === 0) {
    return <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6"><EmptyState icon={<ShoppingBag className="h-6 w-6" />} title="Your cart is empty" text="Add something you love and it will show up here." action={<Link href="/shop" className="inline-flex h-10 items-center rounded-lg bg-primary px-5 text-sm font-semibold text-on-primary">Continue shopping</Link>} /></div>;
  }
  if (error && !priced) return <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6"><ErrorState message="We could not load your cart." onRetry={() => refetch()} /></div>;
  const p = priced!;
  const staleCoupon = coupon && p.couponError;

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Your cart <span className="text-base font-normal text-muted">({p.count} {p.count === 1 ? "item" : "items"})</span></h1>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <ul className="space-y-3" aria-label="Items in your cart">
          {p.lines.map((l) => (
            <li key={l.id} className="rounded-2xl border border-line bg-surface p-3 sm:p-4">
              <div className="flex gap-3 sm:gap-4">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-soft sm:h-24 sm:w-24">
                  {l.image ? <img src={`/api/images/${l.image}`} alt="" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-muted"><ShoppingBag className="h-6 w-6" aria-hidden /></div>}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      {l.brand && <p className="text-[11px] font-medium uppercase tracking-wider text-muted">{l.brand}</p>}
                      {l.slug ? <Link href={`/product/${l.slug}`} className="line-clamp-2 text-sm font-semibold hover:text-brand-strong">{l.name}</Link> : <p className="text-sm font-semibold">{l.name}</p>}
                      {!l.error && <p className="mt-0.5 text-sm text-muted">{rupees(l.price)} each</p>}
                    </div>
                    <button onClick={() => removeFromCart(l.id)} aria-label={`Remove ${l.name}`} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-soft hover:text-bad"><Trash2 className="h-4 w-4" /></button>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    {!l.error || l.price > 0 ? (
                      <div className="inline-flex items-center rounded-lg border border-line" role="group" aria-label={`Quantity of ${l.name}`}>
                        <button onClick={() => setQty(l.id, l.qty - 1)} aria-label="Decrease quantity" className="flex h-9 w-9 items-center justify-center hover:bg-soft"><Minus className="h-4 w-4" /></button>
                        <span className="w-8 text-center text-sm font-medium" aria-live="polite">{l.qty}</span>
                        <button onClick={() => setQty(l.id, l.qty + 1)} disabled={l.qty >= Math.min(20, l.stock)} aria-label="Increase quantity" className="flex h-9 w-9 items-center justify-center hover:bg-soft disabled:opacity-40"><Plus className="h-4 w-4" /></button>
                      </div>
                    ) : <span />}
                    <p className="text-base font-bold">{l.error ? "" : rupees(l.lineTotal)}</p>
                  </div>
                  {l.error && <p role="alert" className="mt-2 text-xs font-medium text-bad">{l.error}</p>}
                </div>
              </div>
            </li>
          ))}
        </ul>

        <aside className="h-fit space-y-4 rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-5 lg:sticky lg:top-24" aria-label="Order summary">
          <h2 className="text-lg font-semibold">Order summary</h2>
          {p.coupon && !staleCoupon ? (
            <div className="flex items-center justify-between rounded-xl bg-brand-soft px-3 py-2 text-sm">
              <span className="flex items-center gap-2 font-medium"><Tag className="h-4 w-4" aria-hidden />{p.coupon.code} <span className="font-normal text-muted">{p.coupon.label}</span></span>
              <button onClick={() => setCoupon("")} aria-label="Remove coupon" className="rounded p-1 hover:bg-soft"><X className="h-4 w-4" /></button>
            </div>
          ) : (
            <form onSubmit={apply} className="space-y-1.5" noValidate>
              <label htmlFor="coupon" className="text-sm font-medium">Coupon code</label>
              <div className="flex gap-2">
                <Input id="coupon" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Enter code" autoComplete="off" aria-invalid={!!codeErr} aria-describedby={codeErr ? "coupon-err" : undefined} />
                <Button type="submit" variant="secondary" loading={applying}>Apply</Button>
              </div>
              {(codeErr || staleCoupon) && <p id="coupon-err" role="alert" className="text-xs text-bad">{codeErr || p.couponError}{staleCoupon && <button type="button" onClick={() => setCoupon("")} className="ml-2 underline">Remove</button>}</p>}
            </form>
          )}
          <FreeShipBar p={p} />
          <Totals p={{ ...p, couponCode: p.coupon?.code }} />
          {p.problems.length > 0 && <p role="alert" className="rounded-lg bg-red-500/10 p-3 text-xs text-bad">Please fix the items marked above before checking out.</p>}
          {p.ok ? <Link href="/checkout" className="flex h-12 w-full items-center justify-center rounded-xl bg-primary text-[15px] font-semibold text-on-primary hover:brightness-95">Proceed to checkout</Link>
            : <button disabled className="h-12 w-full rounded-xl bg-primary text-[15px] font-semibold text-on-primary opacity-50">Proceed to checkout</button>}
          <Link href="/shop" className="block text-center text-sm text-muted hover:text-ink">Continue shopping</Link>
        </aside>
      </div>
    </div>
  );
}
