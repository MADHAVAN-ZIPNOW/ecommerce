"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { cn, rupees } from "@/lib/utils";

type Cat = { name: string; slug: string; count: number };
const SORTS = [["new", "Newest"], ["popular", "Popular"], ["price-asc", "Price: Low to High"], ["price-desc", "Price: High to Low"], ["rating", "Top rated"]] as const;
const PRESETS = [{ label: "Under ₹500", min: 0, max: 50000 }, { label: "₹500 to ₹1,000", min: 50000, max: 100000 }, { label: "₹1,000 to ₹2,500", min: 100000, max: 250000 }, { label: "₹2,500 to ₹5,000", min: 250000, max: 500000 }, { label: "Above ₹5,000", min: 500000, max: 0 }];

function useShopQuery() {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const get = (k: string) => sp.get(k) ?? "";
  const push = (patch: Record<string, string | null>) => {
    const p = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) { if (v) p.set(k, v); else p.delete(k); }
    p.delete("page");
    const s = p.toString();
    router.push(s ? `${path}?${s}` : path, { scroll: false });
  };
  return { get, push, clear: () => router.push(path, { scroll: false }) };
}

function Filters({ categories, onDone }: { categories: Cat[]; onDone?: () => void }) {
  const { get, push } = useShopQuery();
  const min = Number(get("min")) || 0, max = Number(get("max")) || 0;
  const [lo, setLo] = React.useState(min ? String(min / 100) : "");
  const [hi, setHi] = React.useState(max ? String(max / 100) : "");
  React.useEffect(() => { setLo(min ? String(min / 100) : ""); setHi(max ? String(max / 100) : ""); }, [min, max]);
  const box = "h-4 w-4 accent-[var(--primary)]";
  return (
    <div className="space-y-7">
      <fieldset>
        <legend className="mb-3 text-sm font-semibold">Categories</legend>
        {categories.length === 0 ? <p className="text-sm text-muted">No categories yet.</p> : (
          <ul className="space-y-1">
            <li><label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-1 py-1.5 text-sm hover:bg-soft"><input type="radio" name="cat" className={box} checked={!get("category")} onChange={() => push({ category: null })} />All products</label></li>
            {categories.map((c) => (
              <li key={c.slug}><label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-1 py-1.5 text-sm hover:bg-soft"><input type="radio" name="cat" className={box} checked={get("category") === c.slug} onChange={() => push({ category: c.slug })} /><span className="flex-1">{c.name}</span><span className="text-xs text-muted">{c.count}</span></label></li>
            ))}
          </ul>
        )}
      </fieldset>
      <fieldset>
        <legend className="mb-3 text-sm font-semibold">Price</legend>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => {
            const on = min === p.min && max === p.max;
            return <button key={p.label} type="button" aria-pressed={on} onClick={() => push(on ? { min: null, max: null } : { min: p.min ? String(p.min) : null, max: p.max ? String(p.max) : null })}
              className={cn("rounded-full border px-3 py-1.5 text-xs font-medium transition-colors", on ? "border-dark bg-dark text-on-dark" : "border-line hover:border-ink")}>{p.label}</button>;
          })}
        </div>
        <form className="mt-3 flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); const a = Math.round(Number(lo) * 100), b = Math.round(Number(hi) * 100); push({ min: a > 0 ? String(a) : null, max: b > 0 ? String(b) : null }); }}>
          <label className="sr-only" htmlFor={`pmin-${onDone ? "m" : "d"}`}>Minimum price in rupees</label>
          <input id={`pmin-${onDone ? "m" : "d"}`} inputMode="numeric" value={lo} onChange={(e) => setLo(e.target.value.replace(/\D/g, ""))} placeholder="Min ₹" className="h-10 w-full min-w-0 rounded-lg border border-line bg-bg px-3 text-sm" />
          <span aria-hidden className="text-muted">to</span>
          <label className="sr-only" htmlFor={`pmax-${onDone ? "m" : "d"}`}>Maximum price in rupees</label>
          <input id={`pmax-${onDone ? "m" : "d"}`} inputMode="numeric" value={hi} onChange={(e) => setHi(e.target.value.replace(/\D/g, ""))} placeholder="Max ₹" className="h-10 w-full min-w-0 rounded-lg border border-line bg-bg px-3 text-sm" />
          <button className="h-10 shrink-0 rounded-lg bg-dark px-3 text-sm font-semibold text-on-dark">Go</button>
        </form>
      </fieldset>
      <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium"><input type="checkbox" className={box} checked={get("inStock") === "1"} onChange={(e) => push({ inStock: e.target.checked ? "1" : null })} />In stock only</label>
      {onDone && <button onClick={onDone} className="h-11 w-full rounded-lg bg-primary text-sm font-semibold text-on-primary">Show results</button>}
    </div>
  );
}

type Sug = { name: string; slug: string; price: number; image: string | null };
function SearchBox() {
  const { get, push } = useShopQuery();
  const router = useRouter();
  const q = get("q");
  const [v, setV] = React.useState(q);
  const [items, setItems] = React.useState<Sug[]>([]);
  const [open, setOpen] = React.useState(false);
  const [active, setActive] = React.useState(-1);
  const wrap = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => setV(q), [q]);
  React.useEffect(() => {
    const t = v.trim();
    if (t.length < 2) { setItems([]); return; }
    const ctl = new AbortController();
    const h = setTimeout(() => {
      fetch(`/api/store/suggest?q=${encodeURIComponent(t)}`, { signal: ctl.signal }).then((r) => r.json()).then((d) => { setItems(d.items ?? []); setActive(-1); }).catch(() => undefined);
    }, 200);
    return () => { clearTimeout(h); ctl.abort(); };
  }, [v]);
  React.useEffect(() => {
    const f = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", f);
    return () => document.removeEventListener("mousedown", f);
  }, []);
  const show = open && items.length > 0;
  return (
    <div ref={wrap} className="relative min-w-0 flex-1 basis-full sm:basis-0">
      <form role="search" onSubmit={(e) => { e.preventDefault(); setOpen(false); if (active >= 0 && items[active]) router.push(`/product/${items[active].slug}`); else push({ q: v.trim() || null }); }}>
        <label htmlFor="shop-q" className="sr-only">Search products</label>
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
        <input id="shop-q" value={v} onChange={(e) => { setV(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} autoComplete="off"
          role="combobox" aria-expanded={show} aria-controls="shop-sug" aria-autocomplete="list" aria-activedescendant={active >= 0 ? `sug-${active}` : undefined}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
            else if (e.key === "ArrowDown" && items.length) { e.preventDefault(); setOpen(true); setActive((a) => (a + 1) % items.length); }
            else if (e.key === "ArrowUp" && items.length) { e.preventDefault(); setActive((a) => (a <= 0 ? items.length - 1 : a - 1)); }
          }}
          placeholder="Search products" className="h-11 w-full rounded-full border border-line bg-bg pl-10 pr-10 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30" />
        {v && <button type="button" aria-label="Clear search" onClick={() => { setV(""); setItems([]); if (q) push({ q: null }); }} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted hover:text-ink"><X className="h-4 w-4" /></button>}
      </form>
      {show && (
        <ul id="shop-sug" role="listbox" aria-label="Suggestions" className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-line bg-bg shadow-card">
          {items.map((s, i) => (
            <li key={s.slug} id={`sug-${i}`} role="option" aria-selected={i === active}>
              <Link href={`/product/${s.slug}`} onClick={() => setOpen(false)} className={cn("flex items-center gap-3 px-3 py-2.5 text-sm", i === active ? "bg-soft" : "hover:bg-soft")}>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-soft text-muted">{s.image ? <img src={`/api/images/${s.image}`} alt="" className="h-full w-full object-cover" /> : s.name.slice(0, 1)}</span>
                <span className="min-w-0 flex-1 truncate font-medium">{s.name}</span>
                <span className="shrink-0 font-semibold">{rupees(s.price)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ShopShell({ categories, total, title, children }: { categories: Cat[]; total: number; title: string; children: React.ReactNode }) {
  const { get, push, clear } = useShopQuery();
  const [sheet, setSheet] = React.useState(false);
  React.useEffect(() => {
    if (!sheet) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setSheet(false);
    document.addEventListener("keydown", k);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", k); document.body.style.overflow = prev; };
  }, [sheet]);

  const chips: { label: string; clear: Record<string, string | null> }[] = [];
  if (get("q")) chips.push({ label: `“${get("q")}”`, clear: { q: null } });
  const cat = categories.find((c) => c.slug === get("category"));
  if (get("category")) chips.push({ label: cat?.name ?? get("category"), clear: { category: null } });
  const min = Number(get("min")) || 0, max = Number(get("max")) || 0;
  if (min || max) chips.push({ label: min && max ? `${rupees(min)} to ${rupees(max)}` : min ? `Above ${rupees(min)}` : `Under ${rupees(max)}`, clear: { min: null, max: null } });
  if (get("inStock") === "1") chips.push({ label: "In stock", clear: { inStock: null } });

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="mb-5"><h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1><p className="mt-1 text-sm text-muted" aria-live="polite">{total} {total === 1 ? "product" : "products"}</p></div>
      <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap sm:gap-3">
        <SearchBox />
        <button onClick={() => setSheet(true)} className="inline-flex h-11 items-center gap-2 rounded-full border border-line px-4 text-sm font-medium hover:border-ink lg:hidden"><SlidersHorizontal className="h-4 w-4" aria-hidden />Filters{chips.length > 0 && <span className="rounded-full bg-dark px-1.5 text-[11px] text-primary">{chips.length}</span>}</button>
        <div className="ml-auto sm:ml-0">
          <label htmlFor="shop-sort" className="sr-only">Sort by</label>
          <select id="shop-sort" value={get("sort") || "new"} onChange={(e) => push({ sort: e.target.value === "new" ? null : e.target.value })} className="h-11 rounded-full border border-line bg-bg px-4 text-sm font-medium focus:border-primary focus:outline-none">
            {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
      </div>
      {chips.length > 0 && (
        <ul className="mt-4 flex flex-wrap items-center gap-2" aria-label="Active filters">
          {chips.map((c) => (
            <li key={c.label}><button onClick={() => push(c.clear)} aria-label={`Remove filter ${c.label}`} className="inline-flex items-center gap-1.5 rounded-full bg-dark py-1.5 pl-3 pr-2 text-xs font-medium text-on-dark">{c.label}<X className="h-3.5 w-3.5 text-primary" aria-hidden /></button></li>
          ))}
          <li><button onClick={clear} className="px-2 text-xs font-semibold text-brand-strong hover:underline">Clear all</button></li>
        </ul>
      )}
      <div className="mt-6 grid gap-8 lg:grid-cols-[250px_1fr]">
        <aside className="hidden lg:block" aria-label="Filters"><div className="sticky top-24 rounded-2xl border border-line p-5"><Filters categories={categories} /></div></aside>
        <div className="min-w-0">{children}</div>
      </div>
      {sheet && (
        <div className="fixed inset-0 z-[60] bg-black/50 lg:hidden" onMouseDown={(e) => e.target === e.currentTarget && setSheet(false)}>
          <div role="dialog" aria-modal="true" aria-label="Filters" className="absolute inset-x-0 bottom-0 flex max-h-[88vh] flex-col rounded-t-3xl bg-bg">
            <div className="flex items-center justify-between border-b border-line px-5 py-4"><h2 className="text-base font-semibold">Filters</h2><button onClick={() => setSheet(false)} aria-label="Close filters" className="rounded-full p-1.5 hover:bg-soft"><X className="h-5 w-5" /></button></div>
            <div className="overflow-y-auto px-5 py-5"><Filters categories={categories} onDone={() => setSheet(false)} /></div>
          </div>
        </div>
      )}
    </div>
  );
}
