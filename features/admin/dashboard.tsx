"use client";
import Link from "next/link";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertTriangle, Boxes, CheckCircle2, Circle, IndianRupee, ShoppingBag, TrendingUp, Users } from "lucide-react";
import { Badge, Card, CardHeader, EmptyState, ErrorState, PageHeader, Skeleton, Stat, StatusBadge } from "@/components/ui";
import { fmtDate, rupees } from "@/lib/utils";
import { useAdmin } from "./kit";

type D = {
  kpi: { revenue: number; orders: number; customers: number; products: number; lowStock: number; avgOrder: number };
  daily: { day: string; sales: number; orders: number }[];
  byStatus: { status: string; count: number }[];
  topProducts: { name: string; units: number }[];
  recent: { id: string; number: string; email: string; total: number; status: string; createdAt: string }[];
  lowStock: { id: string; name: string; sku: string; stock: number }[];
  checklist: Record<"category" | "product" | "banner" | "colours" | "shipping", boolean>;
};
const STATUS_COLOURS: Record<string, string> = { PLACED: "#3b82f6", CONFIRMED: "#8b5cf6", SHIPPED: "#f59e0b", DELIVERED: "#16a34a", CANCELLED: "#9ca3af", RETURNED: "#dc2626" };
const STEPS = [
  { key: "category", label: "Add your first category", href: "/admin/categories" },
  { key: "product", label: "Add your first product", href: "/admin/products" },
  { key: "banner", label: "Upload a hero banner", href: "/admin/banners" },
  { key: "colours", label: "Choose your colours", href: "/admin/appearance" },
  { key: "shipping", label: "Set shipping", href: "/admin/settings" },
] as const;

export function Dashboard() {
  const { data, loading, error, retry } = useAdmin<D>("/api/admin/dashboard");
  if (error) return <><PageHeader title="Dashboard" /><Card><ErrorState message={error} onRetry={retry} /></Card></>;
  const k = data?.kpi;
  const todo = data ? STEPS.filter((s) => !data.checklist[s.key]) : [];
  return (
    <>
      <PageHeader title="Dashboard" subtitle="How the store is doing." />
      {data && todo.length > 0 && (
        <Card className="mb-6 p-5">
          <h2 className="text-[15px] font-semibold">Get your store ready</h2>
          <p className="text-sm text-muted">{STEPS.length - todo.length} of {STEPS.length} done.</p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {STEPS.map((s) => { const done = data.checklist[s.key]; return (
              <li key={s.key}><Link href={s.href} className="flex items-center gap-2.5 rounded-xl border border-line px-3 py-2.5 text-sm hover:bg-soft">
                {done ? <CheckCircle2 className="h-5 w-5 text-ok" aria-hidden /> : <Circle className="h-5 w-5 text-muted" aria-hidden />}
                <span className={done ? "text-muted line-through" : "font-medium"}>{s.label}</span></Link></li>
            ); })}
          </ul>
        </Card>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        {loading || !k ? Array.from({ length: 6 }).map((_, i) => <Card key={i} className="p-5"><Skeleton className="h-4 w-20" /><Skeleton className="mt-4 h-8 w-24" /></Card>) : <>
          <Stat label="Revenue" value={rupees(Math.round(k.revenue / 100) * 100)} icon={<IndianRupee className="h-4 w-4" />} />
          <Stat label="Orders" value={k.orders} icon={<ShoppingBag className="h-4 w-4" />} tone="blue" />
          <Stat label="Customers" value={k.customers} icon={<Users className="h-4 w-4" />} tone="green" />
          <Stat label="Avg. order" value={rupees(Math.round(k.avgOrder / 100) * 100)} icon={<TrendingUp className="h-4 w-4" />} tone="amber" />
          <Stat label="Products" value={k.products} icon={<Boxes className="h-4 w-4" />} />
          <Stat label="Low stock" value={k.lowStock} hint="5 or fewer left" icon={<AlertTriangle className="h-4 w-4" />} tone={k.lowStock ? "red" : "gray"} />
        </>}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Sales, last 30 days" subtitle="Orders that were not cancelled or returned" />
          <div className="h-64 px-2 pb-4 pt-2" role="img" aria-label="Sales per day for the last 30 days">
            {loading || !data ? <Skeleton className="mx-3 h-full" /> : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.daily} margin={{ left: 4, right: 12, top: 8 }}>
                  <defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--primary)" stopOpacity={0.4} /><stop offset="100%" stopColor="var(--primary)" stopOpacity={0} /></linearGradient></defs>
                  <CartesianGrid vertical={false} stroke="var(--line)" />
                  <XAxis dataKey="day" tickFormatter={(d: string) => d.slice(8) + "/" + d.slice(5, 7)} tick={{ fontSize: 11, fill: "var(--muted)" }} interval={4} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={(v: number) => (v >= 100000 ? Math.round(v / 100000) + "k" : String(v / 100))} tick={{ fontSize: 11, fill: "var(--muted)" }} width={44} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(v) => [rupees(Number(v)), "Sales"]} labelFormatter={(l) => fmtDate(String(l))} contentStyle={{ borderRadius: 12, border: "1px solid var(--line)" }} />
                  <Area type="monotone" dataKey="sales" stroke="var(--primary)" strokeWidth={2.5} fill="url(#sg)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
        <Card>
          <CardHeader title="Orders by status" />
          <div className="h-64 px-2 pb-4">
            {loading || !data ? <Skeleton className="mx-3 mt-3 h-full" /> : data.byStatus.length === 0 ? <EmptyState title="No orders yet" text="Orders will show up here." /> : (
              <>
                <ResponsiveContainer width="100%" height="75%">
                  <PieChart><Pie data={data.byStatus} dataKey="count" nameKey="status" innerRadius={42} outerRadius={70} paddingAngle={2}>
                    {data.byStatus.map((s) => <Cell key={s.status} fill={STATUS_COLOURS[s.status] ?? "#999"} />)}</Pie><Tooltip /></PieChart>
                </ResponsiveContainer>
                <ul className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-xs">{data.byStatus.map((s) => <li key={s.status} className="flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ background: STATUS_COLOURS[s.status] }} />{s.status.toLowerCase()} {s.count}</li>)}</ul>
              </>
            )}
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Top 5 products" subtitle="By units sold" />
          <div className="h-56 px-2 pb-4">
            {loading || !data ? <Skeleton className="mx-3 mt-3 h-full" /> : data.topProducts.length === 0 ? <EmptyState title="No sales yet" /> : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.topProducts} layout="vertical" margin={{ left: 8, right: 16 }}>
                  <XAxis type="number" hide /><YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 11, fill: "var(--text)" }} axisLine={false} tickLine={false} tickFormatter={(v: string) => (v.length > 18 ? v.slice(0, 17) + "…" : v)} />
                  <Tooltip cursor={{ fill: "var(--soft)" }} /><Bar dataKey="units" fill="var(--primary)" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
        <Card>
          <CardHeader title="Low stock" subtitle="5 or fewer left" action={<Link href="/admin/products" className="text-xs text-brand-strong hover:underline">All products</Link>} />
          <div className="px-5 pb-4 pt-2">
            {loading || !data ? <Skeleton className="h-24" /> : data.lowStock.length === 0 ? <p className="py-8 text-center text-sm text-muted">Every product has enough stock.</p> : (
              <ul className="divide-y divide-line">{data.lowStock.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-2.5 text-sm"><div className="min-w-0"><p className="truncate font-medium">{p.name}</p><p className="text-xs text-muted">{p.sku}</p></div>
                  <Badge tone={p.stock === 0 ? "red" : "amber"}>{p.stock === 0 ? "Out of stock" : `${p.stock} left`}</Badge></li>))}</ul>
            )}
          </div>
        </Card>
      </div>

      <Card className="mt-4 overflow-hidden">
        <CardHeader title="Recent orders" action={<Link href="/admin/orders" className="text-xs text-brand-strong hover:underline">View all</Link>} />
        <div className="overflow-x-auto px-2 pb-3 pt-2">
          {loading || !data ? <Skeleton className="m-3 h-24" /> : data.recent.length === 0 ? <EmptyState title="No orders yet" text="When customers buy, their orders appear here." /> : (
            <table className="w-full text-sm"><thead><tr className="text-left text-xs uppercase tracking-wide text-muted"><th className="px-3 py-2">Order</th><th className="px-3 py-2">Customer</th><th className="px-3 py-2">Date</th><th className="px-3 py-2">Status</th><th className="px-3 py-2 text-right">Total</th></tr></thead>
              <tbody>{data.recent.map((o) => <tr key={o.id} className="border-t border-line"><td className="px-3 py-2.5 font-medium"><Link className="hover:underline" href={`/admin/orders/${o.id}`}>{o.number}</Link></td><td className="px-3 py-2.5">{o.email}</td><td className="px-3 py-2.5">{fmtDate(o.createdAt)}</td><td className="px-3 py-2.5"><StatusBadge status={o.status} /></td><td className="px-3 py-2.5 text-right">{rupees(o.total)}</td></tr>)}</tbody></table>
          )}
        </div>
      </Card>
    </>
  );
}
