"use client";
import * as React from "react";
import Link from "next/link";
import { Copy, Plus } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/client";
import { Avatar, Badge, Button, Confirm, Drawer, Field, Input, Modal, PageHeader } from "@/components/ui";
import { DataTable, type Column } from "@/components/data-table";
import { useUser } from "@/components/providers";
import { fmtDate, fmtDateTime, rupees } from "@/lib/utils";
import { fieldErrors, useAction, useAdmin } from "./kit";
import { OrderBadge } from "./orders";

type Cust = { id: string; name: string; email: string; phone: string; role: "ADMIN" | "CUSTOMER"; active: boolean; createdAt: string; lastLoginAt: string | null; orders: number; spent: number };

export function CustomersPage() {
  const { data, loading, error, retry } = useAdmin<{ items: Cust[] }>("/api/admin/customers");
  const [open, setOpen] = React.useState<string | null>(null);
  const columns: Column<Cust>[] = [
    { key: "name", header: "Customer", sortValue: (r) => r.name.toLowerCase(), cell: (r) => <div className="flex items-center gap-3"><Avatar name={r.name} size={32} /><div><p className="font-medium">{r.name}{r.role === "ADMIN" && <Badge tone="brand" className="ml-2">Admin</Badge>}</p><p className="text-xs text-muted">{r.email}</p></div></div>, csv: (r) => r.name },
    { key: "email", header: "Email", hideOnMobile: true, csv: (r) => r.email, cell: () => null, className: "hidden" },
    { key: "phone", header: "Phone", hideOnMobile: true },
    { key: "orders", header: "Orders", sortValue: (r) => r.orders },
    { key: "spent", header: "Total spent", sortValue: (r) => r.spent, cell: (r) => rupees(r.spent), csv: (r) => r.spent / 100 },
    { key: "createdAt", header: "Joined", hideOnMobile: true, sortValue: (r) => r.createdAt, cell: (r) => fmtDate(r.createdAt), csv: (r) => fmtDate(r.createdAt) },
    { key: "active", header: "Status", cell: (r) => <Badge tone={r.active ? "green" : "gray"}>{r.active ? "Active" : "Deactivated"}</Badge>, csv: (r) => (r.active ? "active" : "deactivated") },
  ];
  return (
    <>
      <PageHeader title="Customers" subtitle="Everyone with an account." />
      <DataTable<Cust> rows={data?.items} columns={columns} loading={loading} error={error} onRetry={retry} exportName="customers" onRowClick={(r) => setOpen(r.id)}
        searchText={(r) => `${r.name} ${r.email} ${r.phone}`}
        filters={[{ label: "Status", options: [{ value: "active", label: "Active" }, { value: "off", label: "Deactivated" }], test: (r, v) => (v === "active") === r.active }, { label: "Type", options: [{ value: "CUSTOMER", label: "Customers" }, { value: "ADMIN", label: "Admins" }], test: (r, v) => r.role === v }]}
        empty={{ title: "No customers yet", text: "Customers appear here after they register or check out." }} />
      {open && <CustomerDrawer id={open} onClose={() => setOpen(null)} />}
    </>
  );
}

type Detail = Omit<Cust, "orders" | "spent"> & { addresses: { id: string; line1: string; line2: string; city: string; state: string; pincode: string }[]; orders: { id: string; number: string; status: string; total: number; createdAt: string }[] };
function CustomerDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const { data: u, loading, error, retry } = useAdmin<Detail>(`/api/admin/customers/${id}`);
  const { run, busy } = useAction();
  const [ask, setAsk] = React.useState(false);
  const toggle = (active: boolean) => run(() => api.patch(`/api/admin/customers/${id}`, { active }), active ? "Account activated." : "Account deactivated.").then(() => setAsk(false));
  return (
    <Drawer open onClose={onClose} title="Customer">
      {error ? <div className="text-sm text-bad">{error} <Button size="sm" variant="secondary" onClick={retry}>Try again</Button></div> : loading || !u ? <p className="text-sm text-muted">Loading…</p> : (
        <div className="space-y-5">
          <div className="flex items-center gap-3"><Avatar name={u.name} size={48} /><div><p className="font-semibold">{u.name}</p><p className="text-sm text-muted">{u.email}</p>{u.phone && <p className="text-sm text-muted">{u.phone}</p>}</div></div>
          <p className="text-xs text-muted">Joined {fmtDate(u.createdAt)}{u.lastLoginAt && ` · last sign-in ${fmtDateTime(u.lastLoginAt)}`}</p>
          <div className="flex items-center gap-2"><Badge tone={u.active ? "green" : "gray"}>{u.active ? "Active" : "Deactivated"}</Badge>
            <Button size="sm" variant={u.active ? "danger" : "secondary"} onClick={() => (u.active ? setAsk(true) : toggle(true))} loading={busy}>{u.active ? "Deactivate" : "Activate"}</Button></div>
          <div><h3 className="mb-2 text-sm font-semibold">Orders ({u.orders.length})</h3>
            {u.orders.length === 0 ? <p className="text-sm text-muted">No orders yet.</p> : <ul className="divide-y divide-line rounded-xl border border-line">{u.orders.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-2 px-3 py-2.5 text-sm"><Link className="font-medium hover:underline" href={`/admin/orders/${o.id}`}>{o.number}</Link><span className="text-xs text-muted">{fmtDate(o.createdAt)}</span><OrderBadge s={o.status} /><span>{rupees(o.total)}</span></li>))}</ul>}</div>
          {u.addresses.length > 0 && <div><h3 className="mb-2 text-sm font-semibold">Addresses</h3><ul className="space-y-1 text-sm text-muted">{u.addresses.map((a) => <li key={a.id}>{[a.line1, a.line2, a.city, a.state, a.pincode].filter(Boolean).join(", ")}</li>)}</ul></div>}
        </div>
      )}
      <Confirm open={ask} onClose={() => setAsk(false)} danger busy={busy} onConfirm={() => toggle(false)} title="Deactivate this account?" text="They will no longer be able to sign in. Their orders stay. You can activate the account again at any time." />
    </Drawer>
  );
}

type Admin = { id: string; name: string; email: string; active: boolean; createdAt: string; lastLoginAt: string | null };
export function TeamPage() {
  const { data, loading, error, retry } = useAdmin<{ items: Admin[] }>("/api/admin/team");
  const me = useUser();
  const { run, busy } = useAction();
  const [add, setAdd] = React.useState(false);
  const [demote, setDemote] = React.useState<Admin | null>(null);
  const [promote, setPromote] = React.useState(false);
  const columns: Column<Admin>[] = [
    { key: "name", header: "Admin", sortValue: (r) => r.name.toLowerCase(), cell: (r) => <div className="flex items-center gap-3"><Avatar name={r.name} size={32} /><div><p className="font-medium">{r.name}{r.id === me?.uid && <Badge className="ml-2">You</Badge>}</p><p className="text-xs text-muted">{r.email}</p></div></div>, csv: (r) => r.name },
    { key: "email", header: "Email", className: "hidden", cell: () => null },
    { key: "createdAt", header: "Added", hideOnMobile: true, cell: (r) => fmtDate(r.createdAt), csv: (r) => fmtDate(r.createdAt) },
    { key: "lastLoginAt", header: "Last sign-in", hideOnMobile: true, cell: (r) => (r.lastLoginAt ? fmtDateTime(r.lastLoginAt) : "Never"), csv: (r) => r.lastLoginAt ?? "" },
    { key: "active", header: "Status", cell: (r) => <Badge tone={r.active ? "green" : "gray"}>{r.active ? "Active" : "Deactivated"}</Badge>, csv: (r) => (r.active ? "active" : "deactivated") },
    { key: "a", header: "", csv: () => "", cell: (r) => <Button size="sm" variant="ghost" disabled={r.id === me?.uid} title={r.id === me?.uid ? "You cannot demote yourself" : undefined} onClick={() => setDemote(r)}>Remove admin access</Button> },
  ];
  return (
    <>
      <PageHeader title="Admins" subtitle="People who can run the store. The last admin can never be removed." actions={<><Button variant="secondary" onClick={() => setPromote(true)}>Promote a customer</Button><Button onClick={() => setAdd(true)}><Plus className="h-4 w-4" />Add admin</Button></>} />
      <DataTable<Admin> rows={data?.items} columns={columns} loading={loading} error={error} onRetry={retry} searchText={(r) => `${r.name} ${r.email}`} />
      {add && <AddAdmin onClose={() => setAdd(false)} />}
      {promote && <PromoteModal onClose={() => setPromote(false)} />}
      <Confirm open={!!demote} onClose={() => setDemote(null)} danger busy={busy} title="Remove admin access?" text={`${demote?.name} becomes a normal customer and loses access to this console.`}
        onConfirm={async () => { await run(() => api.patch(`/api/admin/team/${demote!.id}`, { role: "CUSTOMER" }), "Admin access removed."); setDemote(null); }} />
    </>
  );
}

function AddAdmin({ onClose }: { onClose: () => void }) {
  const [email, setEmail] = React.useState("");
  const [name, setName] = React.useState("");
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [created, setCreated] = React.useState<{ email: string; password: string } | null>(null);
  const { run, busy } = useAction();
  const save = async () => {
    const r = await run(async () => { try { return await api.post<{ email: string; password: string }>("/api/admin/team", { email, name }); } catch (e) { setErrors(fieldErrors(e)); throw e; } });
    if (r) setCreated(r);
  };
  return (
    <Modal open onClose={onClose} title={created ? "Admin created" : "Add an admin"} footer={created ? <Button onClick={onClose}>I have saved the password</Button> : <><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={busy} onClick={save}>Create admin</Button></>}>
      {created ? (
        <div className="space-y-3 text-sm"><p>Share these sign-in details with <b>{created.email}</b>. The password is shown <b>only once</b>.</p>
          <div className="flex items-center gap-2 rounded-xl border border-line bg-soft p-3"><code className="flex-1 break-all font-mono text-base">{created.password}</code>
            <Button size="icon" variant="secondary" aria-label="Copy password" onClick={() => { void navigator.clipboard.writeText(created.password); toast.success("Copied."); }}><Copy className="h-4 w-4" /></Button></div></div>
      ) : <div className="space-y-4"><Field label="Name" error={errors.name} required><Input value={name} onChange={(e) => setName(e.target.value)} /></Field><Field label="Email" error={errors.email} required><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field></div>}
    </Modal>
  );
}

function PromoteModal({ onClose }: { onClose: () => void }) {
  const { data } = useAdmin<{ items: Cust[] }>("/api/admin/customers");
  const [q, setQ] = React.useState("");
  const { run, busy } = useAction();
  const list = (data?.items ?? []).filter((c) => c.role === "CUSTOMER" && c.active && (c.email + c.name).toLowerCase().includes(q.toLowerCase())).slice(0, 8);
  return (
    <Modal open onClose={onClose} title="Promote a customer to admin" footer={<Button variant="secondary" onClick={onClose}>Close</Button>}>
      <Field label="Search by name or email"><Input value={q} onChange={(e) => setQ(e.target.value)} /></Field>
      <ul className="mt-3 divide-y divide-line">{list.map((c) => <li key={c.id} className="flex items-center justify-between gap-2 py-2 text-sm"><span>{c.name}<br /><span className="text-xs text-muted">{c.email}</span></span>
        <Button size="sm" loading={busy} onClick={() => run(() => api.patch(`/api/admin/team/${c.id}`, { role: "ADMIN" }), `${c.name} is now an admin.`)}>Make admin</Button></li>)}
        {list.length === 0 && <li className="py-4 text-sm text-muted">No matching active customers.</li>}</ul>
    </Modal>
  );
}
