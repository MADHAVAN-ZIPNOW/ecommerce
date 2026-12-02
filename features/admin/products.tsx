"use client";
import * as React from "react";
import { toast } from "sonner";
import { Plus, Upload, Star, Flame, Sparkles, Check } from "lucide-react";
import { api } from "@/lib/client";
import { Badge, Button, Confirm, Drawer, Field, Input, Modal, PageHeader, Select, Textarea } from "@/components/ui";
import { DataTable, type Column } from "@/components/data-table";
import { cn, fromPaise, percentOff, rupees, slugify, toPaise } from "@/lib/utils";
import { fieldErrors, Img, MultiImagePicker, parseCsv, Section, Switch, useAction, useAdmin } from "./kit";

type Row = { id: string; name: string; slug: string; sku: string; brand: string; price: number; comparePrice: number | null; stock: number; active: boolean; featured: boolean; bestSeller: boolean; categoryId: string; category: string; image: string | null };
type Cat = { id: string; name: string };
const stockTone = (n: number) => (n === 0 ? "red" : n <= 5 ? "amber" : "green") as "red" | "amber" | "green";

/** Price or stock typed straight into the table: press Enter to save. */
function QuickCell({ row, field }: { row: Row; field: "price" | "stock" }) {
  const initial = field === "price" ? fromPaise(row.price) : String(row.stock);
  const [v, setV] = React.useState(initial);
  const [state, setState] = React.useState<"idle" | "saving" | "ok" | "err">("idle");
  const { run } = useAction();
  React.useEffect(() => setV(initial), [initial]);
  const save = async () => {
    if (v === initial) return;
    const body = field === "price" ? { price: toPaise(v) } : { stock: Number.parseInt(v, 10) };
    if (field === "stock" && !/^\d+$/.test(v.trim())) { toast.error("Stock must be a whole number."); setState("err"); return; }
    setState("saving");
    const r = await run(() => api.patch(`/api/admin/products/${row.id}`, body), field === "price" ? "Price updated." : "Stock updated.");
    setState(r ? "ok" : "err");
    if (r) setTimeout(() => setState("idle"), 1200);
  };
  return (
    <div className="relative w-24" onClick={(e) => e.stopPropagation()}>
      {field === "price" && <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-xs text-muted">₹</span>}
      <input value={v} inputMode={field === "price" ? "decimal" : "numeric"} aria-label={`${field === "price" ? "Price in rupees" : "Stock"} for ${row.name}`}
        onChange={(e) => { setV(e.target.value); setState("idle"); }} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void save(); } if (e.key === "Escape") setV(initial); }}
        className={cn("h-8 w-full rounded-md border bg-surface px-2 text-sm focus:border-brand focus:outline-none", field === "price" && "pl-5",
          state === "err" ? "border-bad" : state === "ok" ? "border-ok" : v !== initial ? "border-brand" : "border-transparent hover:border-line",
          field === "stock" && row.stock === 0 ? "text-bad" : field === "stock" && row.stock <= 5 ? "text-warn" : "")} />
      {state === "ok" && <Check className="absolute right-1.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ok" aria-hidden />}
      {state === "saving" && <span className="sr-only" role="status">Saving</span>}
    </div>
  );
}

export function ProductsPage() {
  const { data, loading, error, retry } = useAdmin<{ items: Row[] }>("/api/admin/products");
  const cats = useAdmin<{ items: Cat[] }>("/api/admin/categories");
  const { run, busy } = useAction();
  const [editing, setEditing] = React.useState<string | "new" | null>(null);
  const [importing, setImporting] = React.useState(false);
  const [confirm, setConfirm] = React.useState<{ title: string; text: string; go: () => void } | null>(null);
  const [moveRows, setMoveRows] = React.useState<Row[] | null>(null);
  const [moveTo, setMoveTo] = React.useState("");

  const bulk = (rows: Row[], action: string, categoryId?: string) =>
    run(() => api.post<{ message: string }>("/api/admin/products/bulk", { ids: rows.map((r) => r.id), action, categoryId }), (r) => r.message);

  const del = (r: Row) => setConfirm({
    title: "Delete product?", text: `"${r.name}" will be removed. If it appears in past orders it is hidden from the store instead, so order history stays intact.`,
    go: async () => { await run(() => api.del<{ message: string }>(`/api/admin/products/${r.id}`), (x) => x.message); setConfirm(null); },
  });

  const columns: Column<Row>[] = [
    { key: "image", header: "", className: "w-14", cell: (r) => <Img id={r.image} alt={r.name} className="h-10 w-10 rounded-lg" />, csv: () => "" },
    { key: "name", header: "Name", sortValue: (r) => r.name.toLowerCase(), cell: (r) => <div className="min-w-[160px]"><p className="font-medium">{r.name}</p>{r.brand && <p className="text-xs text-muted">{r.brand}</p>}</div> },
    { key: "sku", header: "SKU", sortValue: (r) => r.sku, hideOnMobile: true },
    { key: "category", header: "Category", sortValue: (r) => r.category, hideOnMobile: true },
    { key: "price", header: "Price (₹)", sortValue: (r) => r.price, cell: (r) => <QuickCell row={r} field="price" />, csv: (r) => fromPaise(r.price) },
    { key: "comparePrice", header: "Compare", className: "hidden", cell: () => null, csv: (r) => (r.comparePrice ? fromPaise(r.comparePrice) : "") },
    { key: "stock", header: "Stock", sortValue: (r) => r.stock, cell: (r) => <QuickCell row={r} field="stock" /> },
    { key: "active", header: "Status", sortValue: (r) => Number(r.active), cell: (r) => <div className="flex flex-wrap gap-1"><Badge tone={r.active ? "green" : "gray"}>{r.active ? "Active" : "Hidden"}</Badge>{r.featured && <Badge tone="brand"><Sparkles className="h-3 w-3" />Featured</Badge>}{r.bestSeller && <Badge tone="amber"><Flame className="h-3 w-3" />Best</Badge>}</div>, csv: (r) => [r.active ? "active" : "hidden", r.featured && "featured", r.bestSeller && "bestseller"].filter(Boolean).join(" ") },
    { key: "actions", header: "", cell: (r) => <div className="flex gap-1" onClick={(e) => e.stopPropagation()}><Button size="sm" variant="secondary" onClick={() => setEditing(r.id)}>Edit</Button><Button size="sm" variant="ghost" onClick={() => del(r)}>Delete</Button></div>, csv: () => "" },
  ];

  return (
    <>
      <PageHeader title="Products" subtitle="Everything you sell. Type a new price or stock straight into the table and press Enter."
        actions={<><Button variant="secondary" onClick={() => setImporting(true)}><Upload className="h-4 w-4" />Import CSV</Button><Button onClick={() => setEditing("new")}><Plus className="h-4 w-4" />Add product</Button></>} />
      <DataTable<Row> rows={data?.items} columns={columns} loading={loading} error={error} onRetry={retry} exportName="products" selectable pageSize={10}
        searchText={(r) => `${r.name} ${r.sku} ${r.brand} ${r.category}`}
        filters={[
          { label: "Category", options: (cats.data?.items ?? []).map((c) => ({ value: c.id, label: c.name })), test: (r, v) => r.categoryId === v },
          { label: "Status", options: [{ value: "active", label: "Active" }, { value: "hidden", label: "Hidden" }], test: (r, v) => (v === "active") === r.active },
          { label: "Stock", options: [{ value: "out", label: "Out of stock" }, { value: "low", label: "Low (5 or fewer)" }, { value: "ok", label: "In stock" }], test: (r, v) => (v === "out" ? r.stock === 0 : v === "low" ? r.stock > 0 && r.stock <= 5 : r.stock > 5) },
        ]}
        bulkActions={[
          { label: "Activate", run: (rs) => bulk(rs, "activate") },
          { label: "Deactivate", run: (rs) => bulk(rs, "deactivate") },
          { label: "Set category", run: (rs) => { setMoveRows(rs); setMoveTo(""); } },
          { label: "Mark featured", run: (rs) => bulk(rs, "featured") },
          { label: "Mark best seller", run: (rs) => bulk(rs, "bestseller") },
          { label: "Delete", danger: true, run: (rs) => setConfirm({ title: `Delete ${rs.length} product(s)?`, text: "Products in past orders are hidden instead of deleted.", go: async () => { await bulk(rs, "delete"); setConfirm(null); } }) },
        ]}
        onRowClick={(r) => setEditing(r.id)}
        empty={{ title: "No products yet", text: "Add your first product, or import many at once from a CSV file.", action: <Button onClick={() => setEditing("new")}><Plus className="h-4 w-4" />Add product</Button> }} />

      {editing && <ProductEditor id={editing} cats={cats.data?.items ?? []} onClose={() => setEditing(null)} />}
      {importing && <ImportModal onClose={() => setImporting(false)} />}
      <Confirm open={!!confirm} onClose={() => setConfirm(null)} onConfirm={() => confirm?.go()} title={confirm?.title ?? ""} text={confirm?.text ?? ""} danger busy={busy} />
      <Modal open={!!moveRows} onClose={() => setMoveRows(null)} title="Set category" footer={<><Button variant="secondary" onClick={() => setMoveRows(null)}>Cancel</Button>
        <Button disabled={!moveTo} loading={busy} onClick={async () => { await bulk(moveRows!, "category", moveTo); setMoveRows(null); }}>Move</Button></>}>
        <Field label={`Move ${moveRows?.length ?? 0} product(s) to`}><Select value={moveTo} onChange={(e) => setMoveTo(e.target.value)}><option value="">Choose a category</option>{cats.data?.items.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
      </Modal>
    </>
  );
}

type Form = {
  name: string; slug: string; slugTouched: boolean; description: string; brand: string; sku: string; price: string; comparePrice: string; stock: string; categoryId: string;
  featured: boolean; bestSeller: boolean; active: boolean; images: string[]; specs: { label: string; value: string }[];
};
const blank: Form = { name: "", slug: "", slugTouched: false, description: "", brand: "", sku: "", price: "", comparePrice: "", stock: "0", categoryId: "", featured: false, bestSeller: false, active: true, images: [], specs: [] };

function ProductEditor({ id, cats, onClose }: { id: string | "new"; cats: Cat[]; onClose: () => void }) {
  const isNew = id === "new";
  const [f, setF] = React.useState<Form>(blank);
  const [loaded, setLoaded] = React.useState(isNew);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [loadErr, setLoadErr] = React.useState<string | null>(null);
  const { run, busy } = useAction();
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));

  React.useEffect(() => {
    if (isNew) { api.get<{ sku: string }>("/api/admin/products?suggestSku=1").then((r) => setF((p) => ({ ...p, sku: r.sku }))).catch(() => undefined); return; }
    api.get<Record<string, unknown>>(`/api/admin/products/${id}`).then((p) => {
      setF({ name: p.name as string, slug: p.slug as string, slugTouched: true, description: p.description as string, brand: p.brand as string, sku: p.sku as string, price: fromPaise(p.price as number),
        comparePrice: p.comparePrice ? fromPaise(p.comparePrice as number) : "", stock: String(p.stock), categoryId: p.categoryId as string, featured: p.featured as boolean, bestSeller: p.bestSeller as boolean,
        active: p.active as boolean, images: p.images as string[], specs: (p.specs as { label: string; value: string }[]) ?? [] });
      setLoaded(true);
    }).catch((e) => setLoadErr(e.message));
  }, [id, isNew]);

  const price = toPaise(f.price), compare = f.comparePrice.trim() ? toPaise(f.comparePrice) : null;
  const slug = f.slugTouched ? f.slug : f.name.trim() ? slugify(f.name) : "";

  const validate = () => {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 2) e.name = "Enter the product name.";
    if (!(price >= 100)) e.price = "Enter a price of at least ₹1.";
    if (compare !== null && compare <= price) e.comparePrice = "Compare-at price must be higher than the price.";
    if (!/^\d+$/.test(f.stock.trim())) e.stock = "Stock must be a whole number, 0 or more.";
    if (!f.categoryId) e.categoryId = "Choose a category.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };
  const save = async () => {
    if (!validate()) { toast.error("Please fix the highlighted fields."); return; }
    const body = { name: f.name.trim(), slug: f.slugTouched ? f.slug : "", description: f.description, brand: f.brand, sku: f.sku, price, comparePrice: compare, stock: Number(f.stock), categoryId: f.categoryId, featured: f.featured, bestSeller: f.bestSeller, active: f.active, images: f.images, specs: f.specs.filter((s) => s.label.trim() && s.value.trim()) };
    try {
      await run(async () => { try { return isNew ? await api.post("/api/admin/products", body) : await api.put(`/api/admin/products/${id}`, body); } catch (x) { setErrors(fieldErrors(x)); throw x; } }, isNew ? "Product added." : "Product saved.").then((r) => r && onClose());
    } catch { /* shown by run */ }
  };

  const cat = cats.find((c) => c.id === f.categoryId)?.name ?? "Category";
  return (
    <Drawer open onClose={onClose} title={isNew ? "Add product" : "Edit product"} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={busy} disabled={!loaded} onClick={save}>{isNew ? "Add product" : "Save changes"}</Button></>}>
      {loadErr ? <p role="alert" className="text-sm text-bad">{loadErr}</p> : !loaded ? <p className="text-sm text-muted">Loading…</p> : (
        <div className="space-y-4">
          <Section title="Live preview">
            <div className="flex gap-3">
              <div className="w-36 shrink-0 overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
                <div className="relative aspect-square bg-soft"><Img id={f.images[0]} alt={f.name || "Product"} className="h-full w-full text-3xl" />
                  {percentOff(price, compare) > 0 && <span className="absolute left-2 top-2 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-on-primary">{percentOff(price, compare)}% OFF</span>}</div>
                <div className="space-y-0.5 p-2.5"><p className="text-[10px] uppercase tracking-wide text-muted">{f.brand || cat}</p><p className="line-clamp-2 text-xs font-medium">{f.name || "Product name"}</p>
                  <p className="text-sm font-semibold">{price ? rupees(price) : "₹0"} {compare && compare > price && <s className="text-[10px] font-normal text-muted">{rupees(compare)}</s>}</p></div>
              </div>
              <p className="text-xs text-muted">This is how the card looks in the store. The first picture is the cover.</p>
            </div>
          </Section>

          <Field label="Name" required error={errors.name}><Input value={f.name} onChange={(e) => set("name", e.target.value)} maxLength={160} /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Web address (slug)" hint={`/product/${slug || "…"}`} error={errors.slug}><Input value={slug} onChange={(e) => setF((p) => ({ ...p, slug: slugify(e.target.value), slugTouched: true }))} /></Field>
            <Field label="SKU" error={errors.sku} hint="Unique stock code, suggested for you."><Input value={f.sku} onChange={(e) => set("sku", e.target.value)} /></Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Category" required error={errors.categoryId}><Select value={f.categoryId} onChange={(e) => set("categoryId", e.target.value)}><option value="">Choose…</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
            <Field label="Brand"><Input value={f.brand} onChange={(e) => set("brand", e.target.value)} /></Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Price (₹)" required error={errors.price}><Input inputMode="decimal" value={f.price} onChange={(e) => set("price", e.target.value)} placeholder="1299" /></Field>
            <Field label="Compare-at price (₹)" error={errors.comparePrice} hint="Optional, the old price."><Input inputMode="decimal" value={f.comparePrice} onChange={(e) => set("comparePrice", e.target.value)} /></Field>
            <Field label="Stock" required error={errors.stock}><Input inputMode="numeric" value={f.stock} onChange={(e) => set("stock", e.target.value)} /></Field>
          </div>
          <Field label="Description"><Textarea rows={5} value={f.description} onChange={(e) => set("description", e.target.value)} /></Field>
          <MultiImagePicker value={f.images} onChange={(v) => set("images", v)} />
          <Section title="Specifications">
            {f.specs.map((s, i) => (
              <div key={i} className="flex gap-2">
                <Input aria-label={`Specification ${i + 1} label`} placeholder="Label (Material)" value={s.label} onChange={(e) => set("specs", f.specs.map((x, k) => (k === i ? { ...x, label: e.target.value } : x)))} />
                <Input aria-label={`Specification ${i + 1} value`} placeholder="Value (Leather)" value={s.value} onChange={(e) => set("specs", f.specs.map((x, k) => (k === i ? { ...x, value: e.target.value } : x)))} />
                <Button type="button" variant="ghost" size="icon" aria-label="Remove row" onClick={() => set("specs", f.specs.filter((_, k) => k !== i))}>×</Button>
              </div>))}
            <Button type="button" variant="secondary" size="sm" onClick={() => set("specs", [...f.specs, { label: "", value: "" }])}><Plus className="h-4 w-4" />Add row</Button>
          </Section>
          <div className="flex flex-wrap gap-x-6 gap-y-3">
            <Switch checked={f.active} onChange={(v) => set("active", v)} label="Active (visible in store)" />
            <Switch checked={f.featured} onChange={(v) => set("featured", v)} label="Featured" />
            <Switch checked={f.bestSeller} onChange={(v) => set("bestSeller", v)} label="Best seller" />
          </div>
          <p className="flex items-center gap-1 text-xs text-muted"><Star className="h-3 w-3" aria-hidden />Prices are saved in paise, so there are never rounding errors.</p>
        </div>
      )}
    </Drawer>
  );
}

type Preview = { total: number; valid: number; created: number; updated: number; rows: { line: number; name: string; errors: string[] }[] };
const SAMPLE = "name,sku,price,comparePrice,stock,category,brand,description\n";
function ImportModal({ onClose }: { onClose: () => void }) {
  const [rows, setRows] = React.useState<Record<string, string>[] | null>(null);
  const [pv, setPv] = React.useState<Preview | null>(null);
  const [done, setDone] = React.useState<Preview | null>(null);
  const { run, busy } = useAction();
  const pick = async (file?: File) => {
    if (!file) return;
    const parsed = parseCsv(await file.text());
    setRows(parsed); setDone(null);
    const r = await run(() => api.post<Preview>("/api/admin/products/import", { rows: parsed, commit: false }));
    setPv(r ?? null);
  };
  const commit = async () => { const r = await run(() => api.post<Preview>("/api/admin/products/import", { rows, commit: true }), (x) => `${x.created} added, ${x.updated} updated.`); if (r) setDone(r); };
  return (
    <Modal open onClose={onClose} wide title="Import products from CSV" footer={<><Button variant="secondary" onClick={onClose}>{done ? "Close" : "Cancel"}</Button>{!done && <Button disabled={!pv || pv.valid === 0} loading={busy} onClick={commit}>Import {pv?.valid ?? 0} valid row(s)</Button>}</>}>
      <p className="text-sm text-muted">Columns: <code>name, sku, price, comparePrice, stock, category, brand, description</code>. Prices are in rupees. Missing categories are created. A row whose SKU already exists updates that product. Add pictures afterwards by editing the product.</p>
      <div className="mt-3 flex items-center gap-2">
        <input type="file" accept=".csv,text/csv" aria-label="Choose a CSV file" onChange={(e) => pick(e.target.files?.[0])} className="text-sm" />
        <a className="text-sm text-brand-strong underline" href={"data:text/csv;charset=utf-8," + encodeURIComponent(SAMPLE)} download="products-template.csv">Download empty template</a>
      </div>
      {done && <p role="status" className="mt-4 rounded-lg bg-emerald-500/10 p-3 text-sm text-ok">Done: {done.created} added, {done.updated} updated, {done.total - done.valid} skipped.</p>}
      {pv && !done && (
        <div className="mt-4">
          <p className="text-sm"><b>{pv.valid}</b> of {pv.total} rows are ready. {pv.total - pv.valid > 0 && <span className="text-bad">{pv.total - pv.valid} have problems and will be skipped.</span>}</p>
          <div className="mt-2 max-h-64 overflow-auto rounded-xl border border-line">
            <table className="w-full text-sm"><thead className="bg-soft text-left text-xs text-muted"><tr><th className="px-3 py-2">Line</th><th className="px-3 py-2">Name</th><th className="px-3 py-2">Result</th></tr></thead>
              <tbody>{pv.rows.map((r) => <tr key={r.line} className="border-t border-line"><td className="px-3 py-1.5">{r.line}</td><td className="px-3 py-1.5">{r.name || "-"}</td><td className="px-3 py-1.5">{r.errors.length ? <span className="text-bad">{r.errors.join(" ")}</span> : <span className="text-ok">OK</span>}</td></tr>)}</tbody></table>
          </div>
        </div>
      )}
    </Modal>
  );
}
