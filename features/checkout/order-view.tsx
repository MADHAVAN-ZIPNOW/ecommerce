"use client";
import * as React from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Circle, Mail, MapPin, Phone, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button, Confirm, ErrorState, StatusBadge } from "@/components/ui";
import { api, ApiError } from "@/lib/client";
import { cn, fmtDateTime, rupees } from "@/lib/utils";
import type { OrderView } from "@/server/orders";
import { Totals } from "./summary";

const STEPS = [["PLACED", "Placed"], ["CONFIRMED", "Confirmed"], ["SHIPPED", "Shipped"], ["DELIVERED", "Delivered"]] as const;
const LABEL: Record<string, string> = { PLACED: "Placed", CONFIRMED: "Confirmed", SHIPPED: "Shipped", DELIVERED: "Delivered", CANCELLED: "Cancelled", RETURNED: "Returned" };

function Timeline({ o }: { o: OrderView }) {
  const at = new Map<string, { time: string; note: string }>();
  for (const e of o.events) if (!at.has(e.status)) at.set(e.status, { time: e.createdAt, note: e.note });
  const branch = o.status === "CANCELLED" || o.status === "RETURNED";
  const steps: { key: string; label: string; done: boolean; bad?: boolean }[] = branch
    ? [...STEPS.map(([k]) => k).filter((k) => at.has(k) || k === "PLACED").map((k) => ({ key: k, label: LABEL[k]!, done: true })), { key: o.status, label: LABEL[o.status]!, done: true, bad: true }]
    : STEPS.map(([k, l], i) => ({ key: k, label: l, done: i <= STEPS.findIndex(([x]) => x === o.status) }));
  return (
    <ol className="space-y-0" aria-label="Order progress">
      {steps.map((s, i) => {
        const ev = at.get(s.key);
        return (
          <li key={s.key} className="flex gap-3">
            <div className="flex flex-col items-center">
              {s.bad ? <XCircle className="h-6 w-6 text-bad" aria-hidden /> : s.done ? <CheckCircle2 className="h-6 w-6 text-brand-strong" aria-hidden /> : <Circle className="h-6 w-6 text-line" aria-hidden />}
              {i < steps.length - 1 && <div className={cn("my-1 w-0.5 flex-1 min-h-6", steps[i + 1]!.done ? "bg-primary" : "bg-line")} />}
            </div>
            <div className="pb-5">
              <p className={cn("text-sm font-semibold", !s.done && "text-muted")}>{s.label}{s.done && <span className="sr-only"> (done)</span>}</p>
              {ev && <p className="text-xs text-muted">{fmtDateTime(ev.time)}</p>}
              {ev?.note && <p className="mt-0.5 text-xs text-muted">{ev.note}</p>}
            </div>
          </li>
        );
      })}
    </ol>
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
          <section className="rounded-2xl border border-line bg-surface p-4 sm:p-5" aria-labelledby="h-track">
            <h2 id="h-track" className="mb-4 text-lg font-semibold">Order status</h2>
            <Timeline o={o} />
            {o.trackingNote && <p className="mt-1 rounded-xl bg-brand-soft p-3 text-sm"><b>Shipping details:</b> {o.trackingNote}</p>}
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
