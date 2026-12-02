"use client";
import { Truck } from "lucide-react";
import { rupees } from "@/lib/utils";
import type { Priced } from "@/server/pricing";

export function FreeShipBar({ p }: { p: Priced }) {
  if (!p.lines.length || p.freeAbove <= 0) return null;
  const after = p.subtotal - p.discount;
  const left = p.freeAbove - after;
  const pct = Math.max(0, Math.min(100, Math.round((after / p.freeAbove) * 100)));
  return (
    <div className="rounded-xl bg-soft p-3 text-sm">
      <p className="flex items-center gap-2 font-medium"><Truck className="h-4 w-4 text-brand-strong" aria-hidden />{left > 0 ? `Add ${rupees(left)} more for free delivery` : "You get free delivery"}</p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Progress to free delivery">
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function Totals({ p }: { p: { subtotal: number; discount: number; shipping: number; total: number; couponCode?: string } }) {
  return (
    <dl className="space-y-2 text-sm">
      <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{rupees(p.subtotal)}</dd></div>
      {p.discount > 0 && <div className="flex justify-between"><dt className="text-muted">Discount{p.couponCode ? ` (${p.couponCode})` : ""}</dt><dd className="text-ok">−{rupees(p.discount)}</dd></div>}
      <div className="flex justify-between"><dt className="text-muted">Shipping</dt><dd>{p.shipping ? rupees(p.shipping) : "Free"}</dd></div>
      <div className="flex justify-between border-t border-line pt-3 text-base font-bold"><dt>Total</dt><dd>{rupees(p.total)}</dd></div>
    </dl>
  );
}
