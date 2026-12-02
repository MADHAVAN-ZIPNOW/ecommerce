"use client";
import * as React from "react";
import Link from "next/link";
import { CalendarClock, ExternalLink, Printer, Truck } from "lucide-react";
import { NEXT_STEP, OrderProgress } from "@/components/store/order-progress";
import { api } from "@/lib/client";
import { Badge, Button, Card, CardHeader, ErrorState, Field, Input, PageHeader, Select, Skeleton, Textarea, type Tone } from "@/components/ui";
import { DataTable, type Column } from "@/components/data-table";
import { fmtDate, fmtDateTime, rupees } from "@/lib/utils";
import { Img, useAction, useAdmin } from "./kit";

export const STATUSES = ["PLACED", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED", "RETURNED"] as const;
const tone: Record<string, Tone> = { PLACED: "blue", CONFIRMED: "brand", SHIPPED: "amber", DELIVERED: "green", CANCELLED: "gray", RETURNED: "red", PAID: "green", PENDING: "amber", FAILED: "red", REFUNDED: "gray" };
export const OrderBadge = ({ s }: { s: string }) => <Badge tone={tone[s] ?? "gray"}>{s.charAt(0) + s.slice(1).toLowerCase()}</Badge>;

type Row = { id: string; number: string; email: string; phone: string; name: string; status: string; paymentMethod: string; paymentStatus: string; total: number; createdAt: string; itemCount: number };

export function OrdersPage() {
  const { data, loading, error, retry } = useAdmin<{ items: Row[] }>("/api/admin/orders");
  const [from, setFrom] = React.useState("");
  const [to, setTo] = React.useState("");
  const [strip, setStrip] = React.useState("");
  const dated = React.useMemo(() => data?.items.filter((o) => (!from || o.createdAt.slice(0, 10) >= from) && (!to || o.createdAt.slice(0, 10) <= to)), [data, from, to]);
  const rows = React.useMemo(() => (strip ? dated?.filter((o) => (strip === "CANCELLED" ? o.status === "CANCELLED" || o.status === "RETURNED" : o.status === strip)) : dated), [dated, strip]);
  const count = (st: string) => dated?.filter((o) => o.status === st).length ?? 0;
  const STRIP: { key: string; label: string; hint: string }[] = [
    { key: "PLACED", label: "New", hint: "waiting for you to confirm" }, { key: "CONFIRMED", label: "To ship", hint: "confirmed, not shipped yet" },
    { key: "SHIPPED", label: "On the way", hint: "shipped, not delivered yet" }, { key: "DELIVERED", label: "Delivered", hint: "completed" }, { key: "CANCELLED", label: "Cancelled", hint: "cancelled or returned" },
  ];
  const columns: Column<Row>[] = [
    { key: "number", header: "Order", sortValue: (r) => r.number, cell: (r) => <Link className="font-medium hover:underline" href={`/admin/orders/${r.id}`}>{r.number}</Link> },
    { key: "createdAt", header: "Date", sortValue: (r) => r.createdAt, cell: (r) => fmtDate(r.createdAt), csv: (r) => fmtDateTime(r.createdAt) },
    { key: "email", header: "Customer", hideOnMobile: true, cell: (r) => <div><p>{r.name || r.email}</p><p className="text-xs text-muted">{r.email}</p></div>, csv: (r) => r.email },
    { key: "itemCount", header: "Items", hideOnMobile: true, sortValue: (r) => r.itemCount },
    { key: "total", header: "Total", sortValue: (r) => r.total, cell: (r) => rupees(r.total), csv: (r) => r.total / 100 },
    { key: "paymentStatus", header: "Payment", hideOnMobile: true, cell: (r) => <span className="flex items-center gap-1.5"><span className="text-xs text-muted">{r.paymentMethod}</span><OrderBadge s={r.paymentStatus} /></span>, csv: (r) => `${r.paymentMethod} ${r.paymentStatus}` },
    { key: "status", header: "Progress", sortValue: (r) => r.status, cell: (r) => <div className="flex min-w-[11rem] flex-col gap-1.5"><OrderBadge s={r.status} /><OrderProgress status={r.status} compact /></div>, csv: (r) => r.status },
  ];
  return (
    <>
      <PageHeader title="Orders" subtitle="See every order and exactly where it is. Click one to move it to the next step, add the courier, or print an invoice." />
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-5" role="group" aria-label="Orders by progress">
        {STRIP.map((c) => {
          const n = c.key === "CANCELLED" ? count("CANCELLED") + count("RETURNED") : count(c.key);
          const on = strip === c.key;
          return (
            <button key={c.key} type="button" aria-pressed={on} onClick={() => setStrip(on ? "" : c.key)}
              className={"rounded-2xl border p-4 text-left transition-all hover:-translate-y-0.5 " + (on ? "border-primary bg-brand-soft shadow-card" : "border-line bg-surface")}>
              <p className="text-2xl font-bold tabular-nums">{n}</p><p className="text-sm font-semibold">{c.label}</p><p className="text-xs text-muted">{c.hint}</p>
            </button>
          );
        })}
      </div>
      <DataTable<Row> rows={rows} columns={columns} loading={loading} error={error} onRetry={retry} exportName="orders" onRowClick={(r) => { window.location.href = `/admin/orders/${r.id}`; }}
        searchText={(r) => `${r.number} ${r.email} ${r.phone} ${r.name}`}
        filters={[
          { label: "Status", options: STATUSES.map((s) => ({ value: s, label: s.charAt(0) + s.slice(1).toLowerCase() })), test: (r, v) => r.status === v },
          { label: "Payment", options: [{ value: "PENDING", label: "Pending" }, { value: "PAID", label: "Paid" }, { value: "FAILED", label: "Failed" }, { value: "REFUNDED", label: "Refunded" }], test: (r, v) => r.paymentStatus === v },
          { label: "Method", options: [{ value: "COD", label: "Cash on Delivery" }, { value: "ONLINE", label: "Online" }], test: (r, v) => r.paymentMethod === v },
        ]}
        toolbar={<div className="flex items-center gap-1.5 text-sm"><label className="sr-only" htmlFor="of">From date</label><Input id="of" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-10 w-36" /><span className="text-muted">to</span><label className="sr-only" htmlFor="ot">To date</label><Input id="ot" type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-10 w-36" /></div>}
        empty={{ title: "No orders yet", text: "Orders placed in your store will show up here." }} />
    </>
  );
}

type Order = {
  id: string; number: string; email: string; phone: string; status: string; paymentMethod: string; paymentStatus: string; paymentRef: string; subtotal: number; discount: number; shipping: number; total: number;
  couponCode: string; carrier: string; trackingNumber: string; trackingUrl: string; eta: string | null; address: { name?: string; phone?: string; line1?: string; line2?: string; city?: string; state?: string; pincode?: string }; note: string; trackingNote: string; createdAt: string;
  items: { id: string; name: string; sku: string; price: number; qty: number; assetId: string | null }[]; events: { id: string; status: string; note: string; createdAt: string }[];
  user: { id: string; name: string; email: string } | null;
};

export function OrderDetail({ id }: { id: string }) {
  const { data: o, loading, error, retry } = useAdmin<Order>(`/api/admin/orders/${id}`);
  const store = useAdmin<{ values: { name: string; address: string; email: string; phone: string } }>("/api/admin/appearance");
  const { run, busy } = useAction();
  const [status, setStatus] = React.useState("");
  const [note, setNote] = React.useState("");
  const [track, setTrack] = React.useState<string | null>(null);
  const [ship, setShip] = React.useState<{ carrier: string; trackingNumber: string; trackingUrl: string; eta: string } | null>(null);
  if (error) return <Card><ErrorState message={error} onRetry={retry} /></Card>;
  if (loading || !o) return <><PageHeader title="Order" /><Card className="space-y-3 p-5"><Skeleton className="h-6 w-48" /><Skeleton className="h-40" /></Card></>;
  const closed = o.status === "CANCELLED" || o.status === "RETURNED";
  const a = o.address ?? {};
  const target = status || o.status;
  const shipNow = ship ?? { carrier: o.carrier, trackingNumber: o.trackingNumber, trackingUrl: o.trackingUrl, eta: o.eta ? o.eta.slice(0, 10) : "" };
  const showShip = target === "SHIPPED" || o.status === "SHIPPED";
  const send = async (to: string) => {
    const body: Record<string, unknown> = { status: to, note, trackingNote: track ?? o.trackingNote };
    if (to === "SHIPPED" || o.status === "SHIPPED" || ship) Object.assign(body, shipNow);
    const r = await run(() => api.patch(`/api/admin/orders/${id}`, body), "Order updated and the customer was e-mailed.");
    if (r) { setNote(""); setStatus(""); setTrack(null); setShip(null); }
  };
  const update = () => send(target);
  const next = NEXT_STEP[o.status];
  return (
    <>
      <div className="print:hidden">
        <PageHeader crumbs={[{ label: "Orders", href: "/admin/orders" }, { label: o.number }]} title={`Order ${o.number}`} subtitle={`Placed ${fmtDateTime(o.createdAt)}`}
          actions={<><OrderBadge s={o.status} /><Button variant="secondary" onClick={() => window.print()}><Printer className="h-4 w-4" />Print invoice</Button></>} />
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <Card className="p-5 sm:p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2"><h3 className="text-[15px] font-semibold">Order progress</h3>
                {o.eta && !closed && o.status !== "DELIVERED" && <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-brand-soft px-3 py-1 text-xs font-medium"><CalendarClock className="h-3.5 w-3.5" aria-hidden />Expected by {fmtDate(o.eta, "EEE, dd MMM yyyy")}</span>}</div>
              <OrderProgress status={o.status} events={o.events} />
              {(o.carrier || o.trackingNumber || o.trackingUrl) && (
                <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl bg-soft px-4 py-3 text-sm"><Truck className="h-4 w-4 text-muted" aria-hidden />
                  {o.carrier && <span><span className="text-muted">Courier:</span> <b>{o.carrier}</b></span>}{o.trackingNumber && <span><span className="text-muted">Tracking:</span> <b>{o.trackingNumber}</b></span>}
                  {/^https?:\/\//i.test(o.trackingUrl) && <a href={o.trackingUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-brand-strong underline">Open tracking page<ExternalLink className="h-3.5 w-3.5" aria-hidden /></a>}</p>
              )}
            </Card>
            <Card className="overflow-hidden"><CardHeader title="Items" />
              <ul className="divide-y divide-line px-5 pb-2 pt-2">{o.items.map((i) => (
                <li key={i.id} className="flex items-center gap-3 py-3"><Img id={i.assetId} alt={i.name} className="h-12 w-12 rounded-lg" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{i.name}</p><p className="text-xs text-muted">{i.sku} · {rupees(i.price)} × {i.qty}</p></div><p className="text-sm font-medium">{rupees(i.price * i.qty)}</p></li>))}</ul>
              <dl className="space-y-1 border-t border-line px-5 py-4 text-sm">
                <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{rupees(o.subtotal)}</dd></div>
                {o.discount > 0 && <div className="flex justify-between"><dt className="text-muted">Discount {o.couponCode && `(${o.couponCode})`}</dt><dd>-{rupees(o.discount)}</dd></div>}
                <div className="flex justify-between"><dt className="text-muted">Shipping</dt><dd>{o.shipping ? rupees(o.shipping) : "Free"}</dd></div>
                <div className="flex justify-between border-t border-line pt-2 text-base font-semibold"><dt>Total</dt><dd>{rupees(o.total)}</dd></div>
              </dl></Card>
            <Card><CardHeader title="Timeline" />
              <ol className="space-y-4 px-5 pb-5 pt-4">{o.events.map((e) => (
                <li key={e.id} className="relative border-l-2 border-line pl-4"><span className="absolute -left-[5px] top-1.5 h-2 w-2 rounded-full bg-primary" /><div className="flex flex-wrap items-center gap-2"><OrderBadge s={e.status} /><span className="text-xs text-muted">{fmtDateTime(e.createdAt)}</span></div>{e.note && <p className="mt-1 text-sm text-muted">{e.note}</p>}</li>))}
                {o.events.length === 0 && <li className="text-sm text-muted">No events yet.</li>}</ol></Card>
          </div>
          <div className="space-y-4">
            <Card className="p-5"><h3 className="text-[15px] font-semibold">Update status</h3>
              {closed ? <p className="mt-2 text-sm text-muted">This order is {o.status.toLowerCase()}, so it can no longer change. Stock was returned to the shelf once.</p> : (
                <div className="mt-3 space-y-3">
                  {next && !(next.to === "SHIPPED" && target === "SHIPPED") && <Button className="w-full" size="lg" loading={busy} onClick={() => (next.to === "SHIPPED" ? setStatus("SHIPPED") : send(next.to))}>{next.label}</Button>}
                  {next && next.to === "SHIPPED" && target === "SHIPPED" && <p role="status" className="rounded-lg bg-brand-soft p-2.5 text-center text-sm font-medium">Add the courier details below, then press <b>Save status</b>.</p>}
                  {next && !(next.to === "SHIPPED" && target === "SHIPPED") && <p className="-mt-1 text-center text-xs text-muted">The customer gets an e-mail and sees the new step at once.</p>}
                  <Field label="Status"><Select value={target} onChange={(e) => setStatus(e.target.value)}>{STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}</Select></Field>
                  {(target === "CANCELLED" || target === "RETURNED") && <p role="alert" className="rounded-lg bg-amber-500/10 p-2 text-xs text-warn">The items will go back into stock, and this cannot be undone.</p>}
                  {showShip && (
                    <div className="space-y-3 rounded-xl border border-line p-3">
                      <p className="text-sm font-semibold">Courier details <span className="font-normal text-muted">(shown to the customer)</span></p>
                      <Field label="Courier"><Input value={shipNow.carrier} onChange={(e) => setShip({ ...shipNow, carrier: e.target.value })} maxLength={80} placeholder="e.g. Delhivery, DTDC, India Post" /></Field>
                      <Field label="Tracking number"><Input value={shipNow.trackingNumber} onChange={(e) => setShip({ ...shipNow, trackingNumber: e.target.value })} maxLength={80} /></Field>
                      <Field label="Tracking link" hint="Optional. The courier's page, starting with https://"><Input value={shipNow.trackingUrl} onChange={(e) => setShip({ ...shipNow, trackingUrl: e.target.value })} maxLength={400} inputMode="url" /></Field>
                      <Field label="Expected delivery date"><Input type="date" value={shipNow.eta} onChange={(e) => setShip({ ...shipNow, eta: e.target.value })} /></Field>
                    </div>
                  )}
                  <Field label="Shipping or tracking note" hint="Optional. Any extra words for the customer."><Input value={track ?? o.trackingNote} onChange={(e) => setTrack(e.target.value)} maxLength={300} /></Field>
                  <Field label="Note (optional)"><Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} className="min-h-[60px]" /></Field>
                  <Button className="w-full" loading={busy} disabled={target === o.status && track === null && ship === null} onClick={update}>{target === o.status ? "Save details" : "Save status"}</Button>
                </div>)}
            </Card>
            <Card className="p-5"><h3 className="text-[15px] font-semibold">Payment</h3>
              <p className="mt-2 flex items-center gap-2 text-sm">{o.paymentMethod === "COD" ? "Cash on Delivery" : "Online"} <OrderBadge s={o.paymentStatus} /></p>
              {o.paymentRef && <p className="mt-1 break-all text-xs text-muted">Ref: {o.paymentRef}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                {o.paymentStatus !== "PAID" && o.paymentStatus !== "REFUNDED" && <Button size="sm" variant="secondary" loading={busy} onClick={() => run(() => api.put(`/api/admin/orders/${id}`, { paymentStatus: "PAID" }), "Marked as paid.")}>Mark as paid</Button>}
                {o.paymentStatus === "PAID" && <Button size="sm" variant="secondary" loading={busy} onClick={() => run(() => api.put(`/api/admin/orders/${id}`, { paymentStatus: "REFUNDED" }), "Marked as refunded.")}>Mark as refunded</Button>}
              </div></Card>
            <Card className="p-5 text-sm"><h3 className="text-[15px] font-semibold">Customer</h3>
              <p className="mt-2">{a.name}</p><p className="text-muted">{o.email}</p><p className="text-muted">{o.phone}</p>
              <p className="mt-3 font-medium">Deliver to</p><address className="not-italic text-muted">{[a.line1, a.line2, a.city, a.state, a.pincode].filter(Boolean).join(", ")}</address>
              {o.note && <><p className="mt-3 font-medium">Customer note</p><p className="text-muted">{o.note}</p></>}</Card>
          </div>
        </div>
      </div>

      {/* Invoice: only shown when printing */}
      <div className="hidden bg-white p-8 text-black print:block">
        <div className="flex justify-between border-b border-gray-300 pb-4"><div><h1 className="text-2xl font-bold">{store.data?.values.name ?? ""}</h1></div><div className="text-right"><p className="text-xl font-semibold">INVOICE</p><p className="text-sm">{o.number}</p><p className="text-sm">{fmtDate(o.createdAt)}</p></div></div>
        <div className="my-4 text-sm"><p className="font-semibold">Bill to</p><p>{a.name}</p><p>{[a.line1, a.line2, a.city, a.state, a.pincode].filter(Boolean).join(", ")}</p><p>{o.email} · {o.phone}</p></div>
        <table className="w-full text-sm"><thead><tr className="border-b border-gray-400 text-left"><th className="py-2">Item</th><th>Qty</th><th className="text-right">Price</th><th className="text-right">Amount</th></tr></thead>
          <tbody>{o.items.map((i) => <tr key={i.id} className="border-b border-gray-200"><td className="py-2">{i.name}<br /><span className="text-xs text-gray-500">{i.sku}</span></td><td>{i.qty}</td><td className="text-right">{rupees(i.price)}</td><td className="text-right">{rupees(i.price * i.qty)}</td></tr>)}</tbody></table>
        <dl className="ml-auto mt-4 w-64 space-y-1 text-sm"><div className="flex justify-between"><dt>Subtotal</dt><dd>{rupees(o.subtotal)}</dd></div>{o.discount > 0 && <div className="flex justify-between"><dt>Discount</dt><dd>-{rupees(o.discount)}</dd></div>}<div className="flex justify-between"><dt>Shipping</dt><dd>{o.shipping ? rupees(o.shipping) : "Free"}</dd></div><div className="flex justify-between border-t border-gray-400 pt-1 text-base font-bold"><dt>Total</dt><dd>{rupees(o.total)}</dd></div></dl>
        <p className="mt-6 text-sm">Payment: {o.paymentMethod === "COD" ? "Cash on Delivery" : "Online"} ({o.paymentStatus.toLowerCase()})</p>
        <p className="mt-8 text-center text-xs text-gray-500">Thank you for shopping with us.</p>
      </div>
    </>
  );
}
