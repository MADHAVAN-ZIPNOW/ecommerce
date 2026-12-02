"use client";
import * as React from "react";
import { Plus } from "lucide-react";
import { api } from "@/lib/client";
import { Badge, Button, Card, Confirm, EmptyState, ErrorState, Field, Input, Modal, PageHeader, Select, Skeleton } from "@/components/ui";
import { fieldErrors, ImagePicker, Switch, useAction, useAdmin } from "./kit";

type B = { id: string; kind: "hero" | "offer"; title: string; subtitle: string; cta: string; href: string; assetId: string | null; sortOrder: number; active: boolean };

/** What the banner looks like in the store, in the store's current colours (the CSS variables of the page). */
function Preview({ b }: { b: Pick<B, "kind" | "title" | "subtitle" | "cta" | "assetId"> }) {
  if (b.kind === "offer") return (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-primary px-4 py-3 text-on-primary"><div><p className="text-sm font-semibold">{b.title || "Offer title"}</p>{b.subtitle && <p className="text-xs opacity-80">{b.subtitle}</p>}</div>{b.cta && <span className="rounded-lg bg-dark px-3 py-1.5 text-xs font-medium text-on-dark">{b.cta}</span>}</div>
  );
  return (
    <div className="relative flex min-h-[150px] items-center overflow-hidden rounded-2xl bg-dark p-5 text-on-dark">
      {b.assetId && <img src={`/api/images/${b.assetId}`} alt="" className="absolute inset-0 h-full w-full object-cover opacity-50" />}
      <div className="relative max-w-[70%]"><p className="text-lg font-semibold leading-tight">{b.title || "Banner title"}</p>{b.subtitle && <p className="mt-1 text-xs opacity-80">{b.subtitle}</p>}
        {b.cta && <span className="mt-3 inline-block rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-on-primary">{b.cta}</span>}</div>
    </div>
  );
}

export function BannersPage() {
  const { data, loading, error, retry } = useAdmin<{ items: B[] }>("/api/admin/banners");
  const { run, busy } = useAction();
  const [edit, setEdit] = React.useState<B | { kind: "hero" | "offer" } | null>(null);
  const [del, setDel] = React.useState<B | null>(null);
  const sections: { kind: "hero" | "offer"; title: string; text: string }[] = [{ kind: "hero", title: "Home hero banners", text: "Big pictures at the top of the home page. Shown in order." }, { kind: "offer", title: "Offer banner", text: "A slim strip announcing an offer." }];
  return (
    <>
      <PageHeader title="Banners" subtitle="Control what shoppers see first. Previews use your store colours." />
      {error ? <Card><ErrorState message={error} onRetry={retry} /></Card> : sections.map((s) => {
        const list = (data?.items ?? []).filter((b) => b.kind === s.kind);
        return (
          <section key={s.kind} className="mb-8">
            <div className="mb-3 flex items-end justify-between gap-3"><div><h2 className="text-lg font-semibold">{s.title}</h2><p className="text-sm text-muted">{s.text}</p></div><Button onClick={() => setEdit({ kind: s.kind })}><Plus className="h-4 w-4" />Add</Button></div>
            {loading ? <Skeleton className="h-40" /> : list.length === 0 ? <Card><EmptyState title={`No ${s.kind === "hero" ? "hero banners" : "offer banner"} yet`} text="Add one to make the home page yours." action={<Button onClick={() => setEdit({ kind: s.kind })}>Add one</Button>} /></Card> : (
              <div className="grid gap-4 md:grid-cols-2">{list.map((b) => (
                <Card key={b.id} className="space-y-3 p-4"><Preview b={b} />
                  <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2 text-sm"><Badge tone={b.active ? "green" : "gray"}>{b.active ? "Showing" : "Hidden"}</Badge><span className="text-muted">Order {b.sortOrder}</span></div>
                    <div className="flex gap-1"><Button size="sm" variant="secondary" onClick={() => setEdit(b)}>Edit</Button><Button size="sm" variant="ghost" onClick={() => setDel(b)}>Delete</Button></div></div></Card>))}</div>)}
          </section>);
      })}
      {edit && <BannerModal init={edit} onClose={() => setEdit(null)} />}
      <Confirm open={!!del} danger busy={busy} onClose={() => setDel(null)} title="Delete banner?" text={`"${del?.title}" will be removed from the store.`} onConfirm={async () => { await run(() => api.del(`/api/admin/banners/${del!.id}`), "Banner deleted."); setDel(null); }} />
    </>
  );
}

function BannerModal({ init, onClose }: { init: B | { kind: "hero" | "offer" }; onClose: () => void }) {
  const row = "id" in init ? init : null;
  const [f, setF] = React.useState({ kind: init.kind, title: row?.title ?? "", subtitle: row?.subtitle ?? "", cta: row?.cta ?? "Shop Now", href: row?.href ?? "/shop", assetId: row?.assetId ?? null, sortOrder: String(row?.sortOrder ?? 0), active: row?.active ?? true });
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const { run, busy } = useAction();
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((p) => ({ ...p, [k]: v }));
  const save = async () => {
    if (f.title.trim().length < 2) { setErrors({ title: "Enter a title." }); return; }
    if (!/^\d+$/.test(f.sortOrder)) { setErrors({ sortOrder: "Whole number." }); return; }
    const body = { ...f, sortOrder: Number(f.sortOrder) };
    const r = await run(async () => { try { return row ? await api.put(`/api/admin/banners/${row.id}`, body) : await api.post("/api/admin/banners", body); } catch (e) { setErrors(fieldErrors(e)); throw e; } }, "Banner saved.");
    if (r) onClose();
  };
  return (
    <Modal open wide onClose={onClose} title={row ? "Edit banner" : "Add banner"} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={busy} onClick={save}>Save</Button></>}>
      <div className="space-y-4">
        <Preview b={f} />
        <Field label="Type"><Select value={f.kind} onChange={(e) => set("kind", e.target.value as "hero" | "offer")}><option value="hero">Hero banner (home page top)</option><option value="offer">Offer banner (strip)</option></Select></Field>
        <Field label="Title" required error={errors.title}><Input value={f.title} maxLength={120} onChange={(e) => set("title", e.target.value)} /></Field>
        <Field label="Subtitle"><Input value={f.subtitle} maxLength={240} onChange={(e) => set("subtitle", e.target.value)} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Button text"><Input value={f.cta} maxLength={40} onChange={(e) => set("cta", e.target.value)} /></Field>
          <Field label="Button link" error={errors.href} hint="/shop or https://…"><Input value={f.href} onChange={(e) => set("href", e.target.value)} /></Field>
          <Field label="Order" error={errors.sortOrder} hint="Lower shows first."><Input inputMode="numeric" value={f.sortOrder} onChange={(e) => set("sortOrder", e.target.value)} /></Field>
        </div>
        <ImagePicker value={f.assetId} onChange={(v) => set("assetId", v)} label="Banner picture" />
        <Switch checked={f.active} onChange={(v) => set("active", v)} label="Showing in the store" />
      </div>
    </Modal>
  );
}
