"use client";
import * as React from "react";
import { Star } from "lucide-react";
import { api, qs } from "@/lib/client";
import { Badge, Button, Card, Confirm, Input, PageHeader, Pagination, Select, Skeleton, ErrorState, EmptyState } from "@/components/ui";
import { DataTable, type Column } from "@/components/data-table";
import { fmtDate, fmtDateTime } from "@/lib/utils";
import { useAction, useAdmin } from "./kit";

type Review = { id: string; rating: number; title: string; comment: string; approved: boolean; createdAt: string; product: string; user: string; email: string };
export function ReviewsPage() {
  const { data, loading, error, retry } = useAdmin<{ items: Review[] }>("/api/admin/reviews");
  const { run, busy } = useAction();
  const [del, setDel] = React.useState<Review | null>(null);
  const columns: Column<Review>[] = [
    { key: "product", header: "Product", sortValue: (r) => r.product, cell: (r) => <span className="font-medium">{r.product}</span> },
    { key: "rating", header: "Rating", sortValue: (r) => r.rating, cell: (r) => <span className="inline-flex items-center gap-1" aria-label={`${r.rating} out of 5`}><Star className="h-4 w-4 fill-current text-warn" aria-hidden />{r.rating}</span> },
    { key: "comment", header: "Review", cell: (r) => <div className="max-w-md"><p className="font-medium">{r.title}</p><p className="line-clamp-2 text-muted">{r.comment}</p></div>, csv: (r) => `${r.title} ${r.comment}` },
    { key: "user", header: "By", hideOnMobile: true, cell: (r) => <div><p>{r.user}</p><p className="text-xs text-muted">{r.email}</p></div> },
    { key: "createdAt", header: "Date", hideOnMobile: true, sortValue: (r) => r.createdAt, cell: (r) => fmtDate(r.createdAt), csv: (r) => fmtDate(r.createdAt) },
    { key: "approved", header: "Status", cell: (r) => <Badge tone={r.approved ? "green" : "amber"}>{r.approved ? "Visible" : "Hidden"}</Badge>, csv: (r) => (r.approved ? "visible" : "hidden") },
    { key: "a", header: "", csv: () => "", cell: (r) => <div className="flex gap-1"><Button size="sm" variant="secondary" disabled={busy} onClick={() => run(() => api.patch(`/api/admin/reviews/${r.id}`, { approved: !r.approved }), r.approved ? "Review hidden." : "Review approved.")}>{r.approved ? "Hide" : "Approve"}</Button><Button size="sm" variant="ghost" onClick={() => setDel(r)}>Delete</Button></div> },
  ];
  return (
    <>
      <PageHeader title="Reviews" subtitle="Approve, hide or delete what shoppers wrote." />
      <DataTable<Review> rows={data?.items} columns={columns} loading={loading} error={error} onRetry={retry} exportName="reviews" searchText={(r) => `${r.product} ${r.title} ${r.comment} ${r.user}`}
        filters={[{ label: "Status", options: [{ value: "v", label: "Visible" }, { value: "h", label: "Hidden" }], test: (r, v) => (v === "v") === r.approved }, { label: "Rating", options: [1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: `${n} star` })), test: (r, v) => r.rating === Number(v) }]}
        empty={{ title: "No reviews yet", text: "Reviews from shoppers will appear here." }} />
      <Confirm open={!!del} danger busy={busy} onClose={() => setDel(null)} title="Delete review?" text="This permanently removes the review." onConfirm={async () => { await run(() => api.del(`/api/admin/reviews/${del!.id}`), "Review deleted."); setDel(null); }} />
    </>
  );
}

export function SubscribersPage() {
  const { data, loading, error, retry } = useAdmin<{ items: { id: string; email: string; createdAt: string }[] }>("/api/admin/subscribers");
  return (
    <>
      <PageHeader title="Subscribers" subtitle="People who signed up for news and offers." />
      <DataTable rows={data?.items} loading={loading} error={error} onRetry={retry} exportName="subscribers" searchText={(r) => r.email} pageSize={15}
        columns={[{ key: "email", header: "Email", sortValue: (r) => r.email }, { key: "createdAt", header: "Subscribed", sortValue: (r) => r.createdAt, cell: (r) => fmtDateTime(r.createdAt), csv: (r) => r.createdAt }]}
        empty={{ title: "No subscribers yet", text: "Sign-ups from the newsletter box in your store land here." }} />
    </>
  );
}

type Log = { id: string; action: string; entity: string; entityId: string; detail: string; createdAt: string; actor: string; actorEmail: string };
export function AuditPage() {
  const [page, setPage] = React.useState(1);
  const [f, setF] = React.useState({ q: "", entity: "", from: "", to: "" });
  const [applied, setApplied] = React.useState(f);
  const { data, loading, error, retry } = useAdmin<{ total: number; size: number; entities: string[]; items: Log[] }>(`/api/admin/audit${qs({ ...applied, page })}`);
  return (
    <>
      <PageHeader title="Audit log" subtitle="Every change made in this console: who, what and when." />
      <Card className="overflow-hidden">
        <form className="flex flex-wrap items-center gap-2 border-b border-line p-3" onSubmit={(e) => { e.preventDefault(); setPage(1); setApplied(f); }}>
          <Input aria-label="Search the log" placeholder="Search detail or admin…" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} className="w-56" />
          <Select aria-label="Type" value={f.entity} onChange={(e) => { const n = { ...f, entity: e.target.value }; setF(n); setPage(1); setApplied(n); }} className="w-40"><option value="">All types</option>{data?.entities.map((x) => <option key={x}>{x}</option>)}</Select>
          <Input aria-label="From date" type="date" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} className="w-40" /><Input aria-label="To date" type="date" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} className="w-40" />
          <Button type="submit" variant="secondary">Filter</Button>
        </form>
        {error ? <ErrorState message={error} onRetry={retry} /> : loading || !data ? <div className="space-y-3 p-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-5" />)}</div> : data.items.length === 0 ? <EmptyState title="Nothing logged" text="No changes match these filters." /> : (
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-line bg-soft/60 text-left text-xs uppercase tracking-wide text-muted"><th className="px-4 py-3">When</th><th className="px-4 py-3">Who</th><th className="px-4 py-3">Action</th><th className="px-4 py-3">Detail</th></tr></thead>
            <tbody>{data.items.map((l) => <tr key={l.id} className="border-b border-line last:border-0"><td className="whitespace-nowrap px-4 py-2.5">{fmtDateTime(l.createdAt)}</td><td className="px-4 py-2.5">{l.actor}</td><td className="px-4 py-2.5"><Badge>{l.action}</Badge></td><td className="px-4 py-2.5 text-muted">{l.entity}{l.detail && `: ${l.detail}`}</td></tr>)}</tbody></table></div>)}
        {data && <div className="border-t border-line px-4 pb-3"><Pagination page={page} size={data.size} total={data.total} onPage={setPage} /></div>}
      </Card>
    </>
  );
}
