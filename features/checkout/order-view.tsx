"use client";
import * as React from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, Copy, ExternalLink, Mail, MapPin, Phone, Truck } from "lucide-react";
import { toast } from "sonner";
import { Button, Confirm, ErrorState, StatusBadge } from "@/components/ui";
import { api, ApiError } from "@/lib/client";
import { fmtDate, fmtDateTime, rupees } from "@/lib/utils";
import { OrderProgress } from "@/components/store/order-progress";
import type { OrderView } from "@/server/orders";
import { Totals } from "./summary";

const HEADLINE: Record<string, string> = {
  PLACED: "We have received your order and will confirm it shortly.",
  CONFIRMED: "Your order is confirmed and is being packed.",
  SHIPPED: "Your order is on its way to you.",
  DELIVERED: "Your order was delivered. We hope you love it!",
  CANCELLED: "This order was cancelled.",
  RETURNED: "This order was returned.",
};

/** Courier, tracking number (with copy) and the link to the courier's own tracking page. */
function CourierCard({ o }: { o: OrderView }) {
  if (!o.carrier && !o.trackingNumber && !o.trackingUrl && !o.trackingNote) return null;
  const link = /^https?:\/\//i.test(o.trackingUrl) ? o.trackingUrl : "";
  return (
    <div className="mt-6 rounded-2xl border border-primary/40 bg-brand-soft p-4">
      <p className="mb-2 flex items-center gap-2 text-sm font-semibold"><Truck className="h-4 w-4" aria-hidden />Delivery details</p>
      <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
        {o.carrier && <div><dt className="text-muted">Courier</dt><dd className="font-medium">{o.carrier}</dd></div>}
        {o.trackingNumber && (
          <div><dt className="text-muted">Tracking number</dt>
            <dd className="flex items-center gap-2 font-medium">{o.trackingNumber}
              <button type="button" onClick={() => { void navigator.clipboard?.writeText(o.trackingNumber); toast.success("Tracking number copied"); }} aria-label="Copy tracking number" className="rounded p-1 text-muted hover:bg-bg hover:text-ink"><Copy className="h-3.5 w-3.5" /></button></dd></div>
        )}
      </dl>
      {o.trackingNote && <p className="mt-2 text-sm text-muted">{o.trackingNote}</p>}
      {link && <a href={link} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary hover:brightness-95">Track with the courier<ExternalLink className="h-4 w-4" aria-hidden /></a>}
    </div>
  );
}

/** Every step so far, newest first, with the time and any note. */
function History({ o }: { o: OrderView }) {
  const label: Record<string, string> = { PLACED: "Order placed", CONFIRMED: "Order confirmed", SHIPPED: "Order shipped", DELIVERED: "Order delivered", CANCELLED: "Order cancelled", RETURNED: "Order returned" };
  const events = [...o.events].reverse();
  if (!events.length) return null;
  return (
    <details className="mt-6 rounded-2xl border border-line p-4" open>
      <summary className="cursor-pointer text-sm font-semibold">Order history</summary>
      <ol className="mt-3 space-y-3">
        {events.map((e, i) => (
          <li key={i} className="relative border-l-2 border-line pl-4 text-sm">
            <span className={"absolute -left-[5px] top-1.5 h-2 w-2 rounded-full " + (i === 0 ? "bg-primary" : "bg-line")} aria-hidden />
            <p className="font-medium">{label[e.status] ?? e.status}</p>
            <p className="text-xs text-muted">{fmtDateTime(e.createdAt)}</p>
            {e.note && <p className="mt-0.5 text-muted">{e.note}</p>}
          </li>
        ))}
      </ol>
    </details>
  );
}

export function OrderPageView({ initial, contact, fresh }: { initial: OrderView; contact: { name: string; email: string; phone: string }; fresh?: boolean }) {
  const qc = useQueryClient();
  const key = ["order", initial.number];
  const q = useQuery({ queryKey: key, initialData: initial, refetchInterval: 30_000, queryFn: () => api.get<OrderView>(`/api/store/orders/${initial.number}`) });
  const o = q.data;
  const [ask, setAsk] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  async function cancel() {
    setBusy(true);
    try { await api.post(`/api/store/orders/${o.number}/cancel`); toast.success("Your order was cancelled."); setAsk(false); await qc.invalidateQueries({ queryKey: key }); }
    catch (e) { toast.error(e instanceof ApiError ? e.message : "Could not cancel the order."); setAsk(false); await qc.invalidateQueries({ queryKey: key }); }
    finally { setBusy(false); }
  }
  if (q.isError && !q.data) return <ErrorState message="We could not load this order." onRetry={() => q.refetch()} />;
  const cancelled = o.status === "CANCELLED";
  const pay = o.paymentMethod === "COD" ? "Cash on Delivery" : o.paymentStatus === "PAID" ? "Paid online" : o.paymentStatus === "FAILED" ? "Online payment failed" : "Online payment pending";

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="rounded-2xl bg-dark p-5 text-on-dark sm:p-7">
        <p className="text-sm opacity-80">{fresh && !cancelled ? "Thank you! Your order is placed." : "Order"}</p>
        <div className="mt-1 flex flex-wrap items-center gap-3"><h1 className="text-xl font-bold sm:text-2xl">{o.number}</h1><StatusBadge status={o.status} /></div>
        <p className="mt-1 text-sm opacity-80">Placed on {fmtDateTime(o.createdAt)}. A confirmation was sent to {o.email}.</p>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-line bg-surface p-4 sm:p-6" aria-labelledby="h-track">
            <h2 id="h-track" className="text-lg font-semibold">Where is my order?</h2>
            <p className="mb-5 mt-1 text-sm text-muted">{HEADLINE[o.status] ?? "Your order was updated."}</p>
            {o.eta && !["DELIVERED", "CANCELLED", "RETURNED"].includes(o.status) && (
              <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary/40 bg-brand-soft px-4 py-1.5 text-sm font-medium"><CalendarClock className="h-4 w-4" aria-hidden />Expected by {fmtDate(o.eta, "EEE, dd MMM yyyy")}</p>
            )}
            <OrderProgress status={o.status} events={o.events} />
            <CourierCard o={o} />
            <History o={o} />
          </section>

          <section className="rounded-2xl border border-line bg-surface p-4 sm:p-5" aria-labelledby="h-items">
            <h2 id="h-items" className="mb-3 text-lg font-semibold">Items</h2>
            <ul className="divide-y divide-line">
              {o.items.map((i, n) => (
                <li key={n} className="flex gap-3 py-3 text-sm">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-soft">{i.assetId && <img src={`/api/images/${i.assetId}`} alt="" className="h-full w-full object-cover" />}</div>
                  <div className="min-w-0 flex-1">{i.slug ? <Link href={`/product/${i.slug}`} className="font-medium hover:text-brand-strong">{i.name}</Link> : <p className="font-medium">{i.name}</p>}<p className="text-muted">{rupees(i.price)} × {i.qty}</p></div>
                  <p className="font-semibold">{rupees(i.price * i.qty)}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="space-y-6">
          <section className="space-y-3 rounded-2xl border border-line bg-surface p-4 sm:p-5" aria-labelledby="h-sum">
            <h2 id="h-sum" className="text-lg font-semibold">Summary</h2>
            <Totals p={{ ...o, couponCode: o.couponCode }} />
            <p className="text-sm"><span className="text-muted">Payment:</span> {pay}</p>
          </section>
          <section className="rounded-2xl border border-line bg-surface p-4 text-sm sm:p-5" aria-labelledby="h-addr">
            <h2 id="h-addr" className="mb-2 flex items-center gap-2 text-lg font-semibold"><MapPin className="h-4 w-4" aria-hidden />Delivery address</h2>
            <p className="font-medium">{o.address.name}</p>
            <p className="text-muted">{o.address.line1}{o.address.line2 ? `, ${o.address.line2}` : ""}<br />{o.address.city}, {o.address.state} {o.address.pincode}<br />{o.address.phone}</p>
            {o.note && <p className="mt-2 text-muted">Note: {o.note}</p>}
          </section>
          {o.canCancel && <Button variant="secondary" className="w-full text-bad" onClick={() => setAsk(true)}>Cancel order</Button>}
          <section className="rounded-2xl bg-soft p-4 text-sm sm:p-5" aria-labelledby="h-help">
            <h2 id="h-help" className="mb-1 text-base font-semibold">Need help?</h2>
            <p className="text-muted">Quote order {o.number} when you contact us.</p>
            {contact.phone && <p className="mt-2 flex items-center gap-2"><Phone className="h-4 w-4" aria-hidden /><a href={`tel:${contact.phone}`} className="hover:underline">{contact.phone}</a></p>}
            {contact.email && <p className="mt-1 flex items-center gap-2"><Mail className="h-4 w-4" aria-hidden /><a href={`mailto:${contact.email}`} className="hover:underline">{contact.email}</a></p>}
            {!contact.phone && !contact.email && <Link href="/contact" className="mt-2 inline-block underline">Contact us</Link>}
          </section>
        </div>
      </div>
      <Confirm open={ask} onClose={() => setAsk(false)} onConfirm={cancel} busy={busy} danger title="Cancel this order?" text="Your items go back on the shelf. This cannot be undone." />
    </div>
  );
}
