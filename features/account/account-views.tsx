"use client";
import { OrderProgress } from "@/components/store/order-progress";
import * as React from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MapPin, Package, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button, Card, Confirm, EmptyState, ErrorState, Field, Input, Modal, Skeleton, StatusBadge, Tabs } from "@/components/ui";
import { api, ApiError } from "@/lib/client";
import { fmtDate, rupees } from "@/lib/utils";
import { AddressForm, emptyAddress, type AddressErrors } from "@/features/checkout/address-form";
import { addressSchema, PHONE_RE, type AddressInput } from "@/features/checkout/schema";

type Profile = { id: string; email: string; name: string; phone: string; createdAt: string };

export function ProfileView() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["profile"], queryFn: () => api.get<Profile>("/api/account/profile") });
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [errs, setErrs] = React.useState<Record<string, string>>({});
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => { if (q.data) { setName(q.data.name); setPhone(q.data.phone); } }, [q.data]);

  const [pw, setPw] = React.useState({ current: "", next: "" });
  const [pwErr, setPwErr] = React.useState<Record<string, string>>({});
  const [pwBusy, setPwBusy] = React.useState(false);

  if (q.isLoading) return <div className="space-y-3"><Skeleton className="h-40 rounded-2xl" /><Skeleton className="h-40 rounded-2xl" /></div>;
  if (q.isError) return <ErrorState message="We could not load your details." onRetry={() => q.refetch()} />;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const f: Record<string, string> = {};
    if (name.trim().length < 2) f.name = "Enter your name.";
    if (phone.trim() && !PHONE_RE.test(phone.trim())) f.phone = "Enter a valid 10-digit mobile number.";
    setErrs(f);
    if (Object.keys(f).length) return;
    setBusy(true);
    try { await api.patch("/api/account/profile", { name, phone }); toast.success("Details saved"); await qc.invalidateQueries({ queryKey: ["profile"] }); }
    catch (x) { if (x instanceof ApiError) setErrs(x.fields ?? { name: x.message }); else toast.error("Could not save."); }
    finally { setBusy(false); }
  }
  async function changePw(e: React.FormEvent) {
    e.preventDefault();
    const f: Record<string, string> = {};
    if (!pw.current) f.current = "Enter your current password.";
    if (pw.next.length < 8) f.next = "Use at least 8 characters."; else if (!/[A-Za-z]/.test(pw.next)) f.next = "Add a letter."; else if (!/[0-9]/.test(pw.next)) f.next = "Add a number.";
    setPwErr(f);
    if (Object.keys(f).length) return;
    setPwBusy(true);
    try { await api.post("/api/account/password", pw); toast.success("Password changed"); setPw({ current: "", next: "" }); }
    catch (x) { setPwErr(x instanceof ApiError ? { current: x.fields?.current ?? "", next: x.fields?.next ?? (x.fields?.current ? "" : x.message) } : { current: "Something went wrong." }); }
    finally { setPwBusy(false); }
  }
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card className="p-5">
        <h2 className="mb-4 text-lg font-semibold">Your details</h2>
        <form onSubmit={save} noValidate className="space-y-4">
          <Field label="Email" hint="Your sign-in email cannot be changed."><Input value={q.data!.email} disabled readOnly /></Field>
          <Field label="Full name" required error={errs.name}><Input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></Field>
          <Field label="Mobile number" error={errs.phone}><Input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" /></Field>
          <Button type="submit" loading={busy} className="bg-primary text-on-primary">Save changes</Button>
        </form>
      </Card>
      <Card className="p-5">
        <h2 className="mb-4 text-lg font-semibold">Change password</h2>
        <form onSubmit={changePw} noValidate className="space-y-4">
          <Field label="Current password" required error={pwErr.current}><Input type="password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} autoComplete="current-password" /></Field>
          <Field label="New password" required error={pwErr.next} hint="At least 8 characters, with a letter and a number."><Input type="password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} autoComplete="new-password" /></Field>
          <Button type="submit" variant="secondary" loading={pwBusy}>Change password</Button>
        </form>
      </Card>
    </div>
  );
}

type OrderRow = { number: string; status: string; paymentMethod: string; paymentStatus: string; total: number; createdAt: string; items: { name: string; qty: number; assetId: string | null }[] };
const FILTERS = [["ALL", "All"], ["ACTIVE", "Active"], ["DELIVERED", "Delivered"], ["CANCELLED", "Cancelled"], ["RETURNED", "Returned"]] as const;

export function OrdersView() {
  const [f, setF] = React.useState<(typeof FILTERS)[number][0]>("ALL");
  const q = useQuery({ queryKey: ["my-orders", f], queryFn: () => api.get<{ orders: OrderRow[] }>(`/api/account/orders${f === "ALL" ? "" : `?status=${f}`}`) });
  return (
    <div className="space-y-4">
      <Tabs tabs={FILTERS.map(([id, label]) => ({ id, label }))} value={f} onChange={setF} />
      {q.isLoading ? <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}</div>
        : q.isError ? <ErrorState message="We could not load your orders." onRetry={() => q.refetch()} />
        : q.data!.orders.length === 0 ? <EmptyState icon={<Package className="h-6 w-6" />} title="No orders here yet" text={f === "ALL" ? "When you place an order it will show up here." : "No orders match this filter."} action={<Link href="/shop" className="inline-flex h-10 items-center rounded-lg bg-primary px-5 text-sm font-semibold text-on-primary">Start shopping</Link>} />
        : (
          <ul className="space-y-3">
            {q.data!.orders.map((o) => (
              <li key={o.number}>
                <Link href={`/account/orders/${o.number}`} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3 shadow-card transition-shadow hover:shadow-md sm:p-4">
                  <div className="flex -space-x-3">{o.items.slice(0, 3).map((i, n) => <div key={n} className="h-14 w-14 overflow-hidden rounded-lg border-2 border-bg bg-soft">{i.assetId && <img src={`/api/images/${i.assetId}`} alt="" className="h-full w-full object-cover" />}</div>)}</div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{o.number}</p>
                    <p className="truncate text-xs text-muted">{o.items.map((i) => `${i.name} × ${i.qty}`).join(", ")}</p>
                    <p className="text-xs text-muted">{fmtDate(o.createdAt)}</p>
                    <div className="mt-2"><OrderProgress status={o.status} compact /></div>
                  </div>
                  <div className="shrink-0 space-y-1 text-right"><StatusBadge status={o.status} /><p className="text-sm font-bold">{rupees(o.total)}</p></div>
                </Link>
              </li>
            ))}
          </ul>
        )}
    </div>
  );
}

type Addr = AddressInput & { id: string; isDefault: boolean };

export function AddressesView() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["addresses"], queryFn: () => api.get<{ addresses: Addr[] }>("/api/account/addresses") });
  const [edit, setEdit] = React.useState<{ id?: string; v: AddressInput; isDefault: boolean } | null>(null);
  const [errs, setErrs] = React.useState<AddressErrors>({});
  const [busy, setBusy] = React.useState(false);
  const [del, setDel] = React.useState<Addr | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: ["addresses"] });

  async function save() {
    if (!edit) return;
    const p = addressSchema.safeParse(edit.v);
    if (!p.success) { const e: AddressErrors = {}; for (const i of p.error.issues) e[i.path[0] as keyof AddressInput] ??= i.message; return setErrs(e); }
    setErrs({}); setBusy(true);
    try {
      const body = { ...p.data, isDefault: edit.isDefault };
      if (edit.id) await api.patch(`/api/account/addresses/${edit.id}`, body); else await api.post("/api/account/addresses", body);
      toast.success("Address saved"); setEdit(null); await refresh();
    } catch (x) { if (x instanceof ApiError) { setErrs((x.fields ?? {}) as AddressErrors); toast.error(x.message); } }
    finally { setBusy(false); }
  }
  async function remove() {
    if (!del) return;
    setBusy(true);
    try { await api.del(`/api/account/addresses/${del.id}`); toast.success("Address removed"); setDel(null); await refresh(); }
    catch { toast.error("Could not remove the address."); }
    finally { setBusy(false); }
  }
  async function makeDefault(a: Addr) {
    try { await api.patch(`/api/account/addresses/${a.id}`, { name: a.name, phone: a.phone, line1: a.line1, line2: a.line2, city: a.city, state: a.state, pincode: a.pincode, isDefault: true }); await refresh(); }
    catch { toast.error("Could not change the default."); }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end"><Button onClick={() => { setErrs({}); setEdit({ v: emptyAddress, isDefault: false }); }} className="bg-primary text-on-primary"><Plus className="h-4 w-4" aria-hidden />Add address</Button></div>
      {q.isLoading ? <div className="grid gap-3 sm:grid-cols-2"><Skeleton className="h-36 rounded-2xl" /><Skeleton className="h-36 rounded-2xl" /></div>
        : q.isError ? <ErrorState message="We could not load your addresses." onRetry={() => q.refetch()} />
        : q.data!.addresses.length === 0 ? <EmptyState icon={<MapPin className="h-6 w-6" />} title="No saved addresses" text="Save an address to check out faster next time." />
        : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {q.data!.addresses.map((a) => (
              <li key={a.id} className="flex flex-col rounded-2xl border border-line bg-surface p-4 text-sm shadow-card">
                <p className="font-semibold">{a.name}{a.isDefault && <span className="ml-2 rounded bg-brand-soft px-1.5 py-0.5 text-[11px] font-medium">Default</span>}</p>
                <p className="mt-1 text-muted">{a.line1}{a.line2 ? `, ${a.line2}` : ""}<br />{a.city}, {a.state} {a.pincode}<br />{a.phone}</p>
                <div className="mt-3 flex flex-wrap gap-2 pt-1">
                  <Button size="sm" variant="secondary" onClick={() => { setErrs({}); setEdit({ id: a.id, v: { name: a.name, phone: a.phone, line1: a.line1, line2: a.line2, city: a.city, state: a.state, pincode: a.pincode }, isDefault: a.isDefault }); }}><Pencil className="h-3.5 w-3.5" aria-hidden />Edit</Button>
                  {!a.isDefault && <Button size="sm" variant="ghost" onClick={() => makeDefault(a)}><Star className="h-3.5 w-3.5" aria-hidden />Make default</Button>}
                  <Button size="sm" variant="ghost" onClick={() => setDel(a)} aria-label={`Delete address for ${a.name}`}><Trash2 className="h-3.5 w-3.5" aria-hidden />Delete</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? "Edit address" : "Add address"} wide
        footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Cancel</Button><Button loading={busy} onClick={save} className="bg-primary text-on-primary">Save address</Button></>}>
        {edit && <div className="space-y-4">
          <AddressForm value={edit.v} onChange={(v) => setEdit({ ...edit, v })} errors={errs} />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-[var(--primary)]" checked={edit.isDefault} onChange={(e) => setEdit({ ...edit, isDefault: e.target.checked })} />Make this my default address</label>
        </div>}
      </Modal>
      <Confirm open={!!del} onClose={() => setDel(null)} onConfirm={remove} busy={busy} danger title="Delete this address?" text="It will be removed from your saved addresses." />
    </div>
  );
}
