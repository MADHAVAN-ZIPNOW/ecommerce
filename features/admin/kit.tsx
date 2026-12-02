"use client";
import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ImagePlus, Loader2, X, AlertTriangle, ArrowLeft, ArrowRight } from "lucide-react";
import { api, ApiError, uploadImage } from "@/lib/client";
import { Button } from "@/components/ui";
import { cn, toCsv } from "@/lib/utils";

export const errMsg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

/** One hook for every admin list/detail load: data, loading flag, readable error, retry. */
export function useAdmin<T>(url: string | null) {
  const q = useQuery({ queryKey: ["admin", url], queryFn: () => api.get<T>(url!), enabled: !!url, staleTime: 0 });
  return { data: q.data, loading: q.isLoading, error: q.error ? errMsg(q.error) : null, retry: () => void q.refetch() };
}
export function useRefresh() {
  const qc = useQueryClient();
  return React.useCallback(() => qc.invalidateQueries({ queryKey: ["admin"] }), [qc]);
}
/** Runs an API call with a toast and a busy flag. */
export function useAction() {
  const [busy, setBusy] = React.useState(false);
  const refresh = useRefresh();
  const run = React.useCallback(async <T,>(fn: () => Promise<T>, ok?: string | ((r: T) => string)): Promise<T | undefined> => {
    setBusy(true);
    try {
      const r = await fn();
      const m = typeof ok === "function" ? ok(r) : ok;
      if (m) toast.success(m);
      await refresh();
      return r;
    } catch (e) { toast.error(errMsg(e)); return undefined; } finally { setBusy(false); }
  }, [refresh]);
  return { run, busy };
}
export const fieldErrors = (e: unknown): Record<string, string> => (e instanceof ApiError && e.fields ? e.fields : {});

export function downloadCsv(name: string, rows: Record<string, unknown>[]) {
  const url = URL.createObjectURL(new Blob([toCsv(rows)], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url; a.download = `${name}.csv`; a.click();
  URL.revokeObjectURL(url);
}

/** Small CSV parser (quotes, commas and line breaks inside quotes). */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let cur: string[] = [], f = "", q = false;
  const t = text.replace(/^﻿/, "");
  for (let i = 0; i < t.length; i++) {
    const c = t[i]!;
    if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ",") { cur.push(f); f = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && t[i + 1] === "\n") i++; cur.push(f); f = ""; if (cur.some((x) => x.trim())) rows.push(cur); cur = []; }
    else f += c;
  }
  cur.push(f); if (cur.some((x) => x.trim())) rows.push(cur);
  const head = (rows.shift() ?? []).map((h) => h.trim().toLowerCase().replace(/[\s_-]/g, ""));
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] ?? "").trim()])));
}

export const Img = ({ id, className, alt = "" }: { id?: string | null; className?: string; alt?: string }) =>
  id ? <img src={`/api/images/${id}`} alt={alt} loading="lazy" className={cn("object-cover", className)} /> :
    <span aria-hidden className={cn("flex items-center justify-center bg-soft text-sm font-semibold text-muted", className)}>{(alt || "?").trim().charAt(0).toUpperCase()}</span>;

export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <label className={cn("inline-flex cursor-pointer items-center gap-2 text-sm", disabled && "opacity-50")}>
      <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)}
        className={cn("relative h-6 w-11 shrink-0 rounded-full border border-line transition-colors", checked ? "bg-primary" : "bg-soft")}>
        <span className={cn("absolute top-0.5 h-4.5 w-4.5 rounded-full bg-white shadow transition-all", checked ? "left-[22px]" : "left-0.5")} style={{ height: 18, width: 18 }} />
      </button>
      <span>{label}</span>
    </label>
  );
}

export const PHOTO_HINT = "Use real photos of the product: at least 800 px on the long side, clean background, the first picture is the cover.";
/** Reads the picture's real size in the browser; returns a warning text when it is small. */
export async function sizeWarning(file: File): Promise<string | null> {
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) return null;
  return Math.max(bmp.width, bmp.height) < 600 ? `"${file.name}" is small (${bmp.width}x${bmp.height}) and may look blurry.` : null;
}
async function uploadWithWarning(file: File) {
  const w = await sizeWarning(file);
  if (w) toast.warning(w);
  return { id: await uploadImage(file), warning: w };
}

/** One picture (category, banner, logo). */
export function ImagePicker({ value, onChange, label = "Picture", hint = true }: { value: string | null; onChange: (id: string | null) => void; label?: string; hint?: boolean }) {
  const [busy, setBusy] = React.useState(false);
  const [warn, setWarn] = React.useState<string | null>(null);
  const ref = React.useRef<HTMLInputElement>(null);
  const pick = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    try { const r = await uploadWithWarning(f); setWarn(r.warning); onChange(r.id); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); if (ref.current) ref.current.value = ""; }
  };
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium">{label}</p>
      <div className="flex items-center gap-3">
        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-line bg-soft">
          {value ? <img src={`/api/images/${value}`} alt="" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-muted"><ImagePlus className="h-6 w-6" aria-hidden /></div>}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" size="sm" loading={busy} onClick={() => ref.current?.click()}>{value ? "Replace" : "Upload"}</Button>
          {value && <Button type="button" variant="ghost" size="sm" onClick={() => { onChange(null); setWarn(null); }}>Remove</Button>}
        </div>
        <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label={`Choose ${label}`} onChange={(e) => pick(e.target.files?.[0])} />
      </div>
      {hint && <p className="text-xs text-muted">{PHOTO_HINT}</p>}
      {warn && <p className="flex items-center gap-1 text-xs text-warn"><AlertTriangle className="h-3.5 w-3.5" aria-hidden />{warn}</p>}
    </div>
  );
}

/** Several pictures: upload, reorder, first is the cover, remove. */
export function MultiImagePicker({ value, onChange }: { value: string[]; onChange: (ids: string[]) => void }) {
  const [busy, setBusy] = React.useState(false);
  const ref = React.useRef<HTMLInputElement>(null);
  const add = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    const ids: string[] = [];
    for (const f of Array.from(files)) {
      try { ids.push((await uploadWithWarning(f)).id); } catch (e) { toast.error(`${f.name}: ${errMsg(e)}`); }
    }
    onChange([...value, ...ids].slice(0, 12));
    setBusy(false);
    if (ref.current) ref.current.value = "";
  };
  const move = (i: number, d: number) => { const n = [...value]; const j = i + d; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j]!, n[i]!]; onChange(n); };
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between"><p className="text-sm font-medium">Pictures</p>
        <Button type="button" variant="secondary" size="sm" loading={busy} onClick={() => ref.current?.click()}><ImagePlus className="h-4 w-4" />Add pictures</Button></div>
      <input ref={ref} type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label="Choose product pictures" onChange={(e) => add(e.target.files)} />
      <p className="text-xs text-muted">{PHOTO_HINT}</p>
      {value.length === 0 && <p role="status" className="flex items-center gap-1.5 rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-warn"><AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />No picture yet: products without a real photo sell poorly.</p>}
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {value.map((id, i) => (
          <li key={id + i} className="group relative overflow-hidden rounded-xl border border-line bg-soft">
            <img src={`/api/images/${id}`} alt={`Picture ${i + 1}`} className="aspect-square w-full object-cover" />
            {i === 0 && <span className="absolute left-1 top-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold text-on-primary">Cover</span>}
            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/55 p-1 text-white">
              <button type="button" aria-label="Move earlier" disabled={i === 0} onClick={() => move(i, -1)} className="rounded p-1 disabled:opacity-30"><ArrowLeft className="h-3.5 w-3.5" /></button>
              <button type="button" aria-label="Remove picture" onClick={() => onChange(value.filter((_, k) => k !== i))} className="rounded p-1"><X className="h-3.5 w-3.5" /></button>
              <button type="button" aria-label="Move later" disabled={i === value.length - 1} onClick={() => move(i, 1)} className="rounded p-1 disabled:opacity-30"><ArrowRight className="h-3.5 w-3.5" /></button>
            </div>
          </li>
        ))}
        {busy && <li className="flex aspect-square items-center justify-center rounded-xl border border-dashed border-line"><Loader2 className="h-5 w-5 animate-spin text-muted" /></li>}
      </ul>
    </div>
  );
}

/** Colour picker plus hex box. */
export function ColorField({ label, value, onChange, error }: { label: string; value: string; onChange: (v: string) => void; error?: string }) {
  const valid = /^#[0-9a-fA-F]{6}$/.test(value);
  const id = React.useId();
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      <div className="flex items-center gap-2">
        <input type="color" aria-label={`${label} picker`} value={valid ? value : "#000000"} onChange={(e) => onChange(e.target.value.toUpperCase())} className="h-10 w-12 cursor-pointer rounded-lg border border-line bg-transparent p-1" />
        <input id={id} value={value} onChange={(e) => onChange(e.target.value.startsWith("#") ? e.target.value : "#" + e.target.value)} maxLength={7} spellCheck={false} aria-invalid={!valid || !!error}
          className="h-10 w-28 rounded-lg border border-line bg-surface px-3 font-mono text-sm uppercase focus:border-brand focus:outline-none" />
      </div>
      {(error || !valid) && <p role="alert" className="text-xs text-bad">{error ?? "Use a colour like #D4A03A."}</p>}
    </div>
  );
}

export const Section = ({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) => (
  <fieldset className={cn("space-y-3 rounded-2xl border border-line p-4", className)}><legend className="px-1 text-sm font-semibold">{title}</legend>{children}</fieldset>
);
