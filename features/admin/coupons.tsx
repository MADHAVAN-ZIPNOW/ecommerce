"use client";
import * as React from "react";
import { Plus } from "lucide-react";
import { api } from "@/lib/client";
import { Badge, Button, Confirm, Field, Input, Modal, PageHeader, Select } from "@/components/ui";
import { DataTable, type Column } from "@/components/data-table";
import { fmtDate, fromPaise, rupees, toPaise } from "@/lib/utils";
import { fieldErrors, Switch, useAction, useAdmin } from "./kit";

type Row = { id: string; code: string; type: "PERCENT" | "FLAT"; value: number; minOrder: number; maxUses: number; usedCount: number; expiresAt: string | null; active: boolean; note: string };
const expired = (r: Row) => !!r.expiresAt && new Date(r.expiresAt) < new Date();
const valueText = (r: Row) => (r.type === "PERCENT" ? `${r.value}% off` : `${rupees(r.value)} off`);

export function CouponsPage() {
  const { data, loading, error, retry } = useAdmin<{ items: Row[] }>("/api/admin/coupons");
  const { run, busy } = useAction();
  const [edit, setEdit] = React.useState<Row | "new" | null>(null);
  const [del, setDel] = React.useState<Row | null>(null);
  const columns: Column<Row>[] = [
    { key: "code", header: "Code", sortValue: (r) => r.code, cell: (r) => <span className="font-mono font-semibold">{r.code}</span> },
    { key: "value", header: "Discount", cell: valueText, csv: valueText },
    { key: "minOrder", header: "Min order", hideOnMobile: true, cell: (r) => (r.minOrder ? rupees(r.minOrder) : "None"), csv: (r) => r.minOrder / 100 },
    { key: "usedCount", header: "Used", sortValue: (r) => r.usedCount, cell: (r) => `${r.usedCount}${r.maxUses ? ` / ${r.maxUses}` : ""}`, csv: (r) => r.usedCount },
    { key: "expiresAt", header: "Expires", hideOnMobile: true, cell: (r) => (r.expiresAt ? fmtDate(r.expiresAt) : "Never"), csv: (r) => r.expiresAt ?? "" },
    { key: "active", header: "Status", cell: (r) => (expired(r) ? <Badge tone="red">Expired</Badge> : r.maxUses && r.usedCount >= r.maxUses ? <Badge tone="amber">Used up</Badge> : <Badge tone={r.active ? "green" : "gray"}>{r.active ? "Active" : "Off"}</Badge>), csv: (r) => (r.active ? "active" : "off") },
    { key: "a", header: "", csv: () => "", cell: (r) => <div className="flex gap-1"><Button size="sm" variant="secondary" onClick={() => setEdit(r)}>Edit</Button><Button size="sm" variant="ghost" onClick={() => setDel(r)}>Delete</Button></div> },
  ];
  return (
    <>
      <PageHeader title="Coupons" subtitle="Discount codes shoppers can use at checkout." actions={<Button onClick={() => setEdit("new")}><Plus className="h-4 w-4" />Add coupon</Button>} />
      <DataTable<Row> rows={data?.items} columns={columns} loading={loading} error={error} onRetry={retry} searchText={(r) => `${r.code} ${r.note}`} exportName="coupons"
        empty={{ title: "No coupons yet", text: "Create a code like WELCOME10 to bring shoppers back.", action: <Button onClick={() => setEdit("new")}><Plus className="h-4 w-4" />Add coupon</Button> }} />
      {edit && <CouponModal row={edit === "new" ? null : edit} onClose={() => setEdit(null)} />}
      <Confirm open={!!del} danger busy={busy} onClose={() => setDel(null)} title="Delete coupon?" text={`${del?.code} will stop working immediately.`} onConfirm={async () => { await run(() => api.del(`/api/admin/coupons/${del!.id}`), "Coupon deleted."); setDel(null); }} />
    </>
  );
}

function CouponModal({ row, onClose }: { row: Row | null; onClose: () => void }) {
  const [f, setF] = React.useState({ code: row?.code ?? "", type: row?.type ?? "PERCENT", value: row ? (row.type === "FLAT" ? fromPaise(row.value) : String(row.value)) : "", minOrder: row?.minOrder ? fromPaise(row.minOrder) : "", maxUses: row?.maxUses ? String(row.maxUses) : "", expiresAt: row?.expiresAt?.slice(0, 10) ?? "", active: row?.active ?? true, note: row?.note ?? "" });
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const { run, busy } = useAction();
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((p) => ({ ...p, [k]: v }));
  const save = async () => {
    const e: Record<string, string> = {};
    const n = Number(f.value);
    if (!/^[A-Za-z0-9_-]{3,24}$/.test(f.code.trim())) e.code = "3 to 24 letters, numbers, - or _.";
    if (!(n > 0)) e.value = "Enter a value.";
    else if (f.type === "PERCENT" && (n > 100 || !Number.isInteger(n))) e.value = "A whole percentage between 1 and 100.";
    if (f.maxUses && !/^\d+$/.test(f.maxUses)) e.maxUses = "Whole number.";
    setErrors(e);
    if (Object.keys(e).length) return;
    const body = { code: f.code.trim().toUpperCase(), type: f.type, value: f.type === "FLAT" ? toPaise(f.value) : n, minOrder: f.minOrder ? toPaise(f.minOrder) : 0, maxUses: Number(f.maxUses || 0), expiresAt: f.expiresAt ? new Date(f.expiresAt + "T23:59:59").toISOString() : null, active: f.active, note: f.note };
    const r = await run(async () => { try { return row ? await api.put(`/api/admin/coupons/${row.id}`, body) : await api.post("/api/admin/coupons", body); } catch (x) { setErrors(fieldErrors(x)); throw x; } }, "Coupon saved.");
    if (r) onClose();
  };
  return (
    <Modal open onClose={onClose} title={row ? "Edit coupon" : "Add coupon"} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={busy} onClick={save}>Save</Button></>}>
      <div className="space-y-4">
        <Field label="Code" required error={errors.code}><Input value={f.code} onChange={(e) => set("code", e.target.value.toUpperCase())} className="font-mono" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Type"><Select value={f.type} onChange={(e) => set("type", e.target.value as "PERCENT" | "FLAT")}><option value="PERCENT">Percent off</option><option value="FLAT">Flat amount off</option></Select></Field>
          <Field label={f.type === "PERCENT" ? "Percent" : "Amount (₹)"} required error={errors.value}><Input inputMode="decimal" value={f.value} onChange={(e) => set("value", e.target.value)} /></Field>
          <Field label="Minimum order (₹)" hint="Empty for none."><Input inputMode="decimal" value={f.minOrder} onChange={(e) => set("minOrder", e.target.value)} /></Field>
          <Field label="Max uses" hint="Empty for unlimited." error={errors.maxUses}><Input inputMode="numeric" value={f.maxUses} onChange={(e) => set("maxUses", e.target.value)} /></Field>
        </div>
        <Field label="Expires on" hint="Empty for no expiry."><Input type="date" value={f.expiresAt} onChange={(e) => set("expiresAt", e.target.value)} /></Field>
        <Field label="Public note" hint="Shown to shoppers on the Offers page."><Input value={f.note} maxLength={200} onChange={(e) => set("note", e.target.value)} /></Field>
        <Switch checked={f.active} onChange={(v) => set("active", v)} label="Active" />
        {row && <p className="text-xs text-muted">Used {row.usedCount} time(s).</p>}
      </div>
    </Modal>
  );
}
