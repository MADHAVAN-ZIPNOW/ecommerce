"use client";
import * as React from "react";
import { ArrowDown, ArrowUp, Plus } from "lucide-react";
import { api } from "@/lib/client";
import { Badge, Button, Confirm, Field, Input, Modal, PageHeader } from "@/components/ui";
import { DataTable, type Column } from "@/components/data-table";
import { fieldErrors, Img, ImagePicker, Switch, useAction, useAdmin } from "./kit";

type Row = { id: string; name: string; slug: string; imageId: string | null; sortOrder: number; active: boolean; products: number };

export function CategoriesPage() {
  const { data, loading, error, retry } = useAdmin<{ items: Row[] }>("/api/admin/categories");
  const { run, busy } = useAction();
  const [edit, setEdit] = React.useState<Row | "new" | null>(null);
  const [del, setDel] = React.useState<Row | null>(null);
  const n = data?.items.length ?? 0;
  const columns: Column<Row>[] = [
    { key: "img", header: "", className: "w-14", cell: (r) => <Img id={r.imageId} alt={r.name} className="h-10 w-10 rounded-lg" />, csv: () => "" },
    { key: "name", header: "Name", sortValue: (r) => r.name.toLowerCase(), cell: (r) => <div><p className="font-medium">{r.name}</p><p className="text-xs text-muted">/{r.slug}</p></div> },
    { key: "products", header: "Products", sortValue: (r) => r.products },
    { key: "active", header: "Status", cell: (r) => <Badge tone={r.active ? "green" : "gray"}>{r.active ? "Active" : "Hidden"}</Badge>, csv: (r) => (r.active ? "active" : "hidden") },
    { key: "order", header: "Order", cell: (r) => { const i = data!.items.indexOf(r); return (
      <div className="flex gap-1"><Button size="icon" variant="secondary" aria-label={`Move ${r.name} up`} disabled={i === 0 || busy} onClick={() => run(() => api.patch(`/api/admin/categories/${r.id}`, { dir: "up" }))}><ArrowUp className="h-4 w-4" /></Button>
        <Button size="icon" variant="secondary" aria-label={`Move ${r.name} down`} disabled={i === n - 1 || busy} onClick={() => run(() => api.patch(`/api/admin/categories/${r.id}`, { dir: "down" }))}><ArrowDown className="h-4 w-4" /></Button></div>); }, csv: (r) => r.sortOrder },
    { key: "a", header: "", cell: (r) => <div className="flex gap-1"><Button size="sm" variant="secondary" onClick={() => setEdit(r)}>Edit</Button><Button size="sm" variant="ghost" onClick={() => setDel(r)}>Delete</Button></div>, csv: () => "" },
  ];
  return (
    <>
      <PageHeader title="Categories" subtitle="Group your products. The order here is the order in the store." actions={<Button onClick={() => setEdit("new")}><Plus className="h-4 w-4" />Add category</Button>} />
      {data?.items.some((r) => r.products === 0) && (
        <div role="status" className="mb-4 rounded-2xl border border-primary/40 bg-brand-soft px-5 py-3 text-sm">
          <b>A category shows in the store only after it has a product.</b> A category on its own is just a folder. Next step: <a href="/admin/products" className="font-semibold underline">add a product</a> and choose this category.
        </div>
      )}
      <DataTable<Row> rows={data?.items} columns={columns} loading={loading} error={error} onRetry={retry} searchText={(r) => r.name} exportName="categories"
        empty={{ title: "No categories yet", text: "Create a category before you add products.", action: <Button onClick={() => setEdit("new")}><Plus className="h-4 w-4" />Add category</Button> }} />
      {edit && <CategoryModal row={edit === "new" ? null : edit} onClose={() => setEdit(null)} />}
      <Confirm open={!!del} danger busy={busy} onClose={() => setDel(null)} title="Delete category?" text={`"${del?.name}" will be deleted. A category that still has products cannot be deleted.`}
        onConfirm={async () => { await run(() => api.del(`/api/admin/categories/${del!.id}`), "Category deleted."); setDel(null); }} />
    </>
  );
}

function CategoryModal({ row, onClose }: { row: Row | null; onClose: () => void }) {
  const [name, setName] = React.useState(row?.name ?? "");
  const [imageId, setImageId] = React.useState<string | null>(row?.imageId ?? null);
  const [active, setActive] = React.useState(row?.active ?? true);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const { run, busy } = useAction();
  const save = async () => {
    if (name.trim().length < 2) { setErrors({ name: "Enter the category name." }); return; }
    const body = { name: name.trim(), imageId, active };
    const r = await run(async () => { try { return row ? await api.put(`/api/admin/categories/${row.id}`, body) : await api.post("/api/admin/categories", body); } catch (e) { setErrors(fieldErrors(e)); throw e; } }, "Saved.");
    if (r) onClose();
  };
  return (
    <Modal open onClose={onClose} title={row ? "Edit category" : "Add category"} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={busy} onClick={save}>Save</Button></>}>
      <div className="space-y-4">
        <Field label="Name" required error={errors.name}><Input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} /></Field>
        <ImagePicker value={imageId} onChange={setImageId} label="Category picture" />
        <Switch checked={active} onChange={setActive} label="Active (visible in store)" />
      </div>
    </Modal>
  );
}
