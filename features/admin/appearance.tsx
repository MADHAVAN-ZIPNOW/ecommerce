"use client";
import * as React from "react";
import { AlertTriangle, CheckCircle2, RotateCcw, ShoppingBag } from "lucide-react";
import { api } from "@/lib/client";
import { Button, Card, CardHeader, Confirm, ErrorState, Field, Input, PageHeader, Skeleton } from "@/components/ui";
import { cn } from "@/lib/utils";
import { checkTheme, HEX, type ThemeKey } from "./contrast";
import { ColorField, fieldErrors, ImagePicker, useAction, useAdmin } from "./kit";

type Vals = Record<ThemeKey, string> & { preset: string; name: string; tagline: string; announcement: string; logoAsset: string };
type Preset = { label: string } & Record<ThemeKey, string>;
type Data = { values: Vals; presets: Record<string, Preset>; defaults: Vals };
const KEYS: { k: ThemeKey; label: string }[] = [
  { k: "primary", label: "Brand / button colour" }, { k: "onPrimary", label: "Text on buttons" }, { k: "dark", label: "Header and footer colour" }, { k: "onDark", label: "Text on header and footer" },
  { k: "bg", label: "Page background" }, { k: "soft", label: "Soft panel background" }, { k: "text", label: "Main text colour" },
];

/** A little storefront drawn with the given colours. */
function MiniStore({ t, name, tagline, announcement, logo, small }: { t: Record<ThemeKey, string>; name: string; tagline: string; announcement?: string; logo?: string; small?: boolean }) {
  const ok = (v: string) => (HEX.test(v) ? v : "#888888");
  const c = Object.fromEntries(Object.entries(t).map(([k, v]) => [k, ok(v)])) as Record<ThemeKey, string>;
  return (
    <div className="overflow-hidden rounded-xl border border-line text-left shadow-sm" style={{ background: c.bg, color: c.text }} aria-hidden={small ? true : undefined}>
      {announcement && !small && <div className="px-3 py-1 text-center text-[10px] font-medium" style={{ background: c.primary, color: c.onPrimary }}>{announcement}</div>}
      <div className="flex items-center justify-between px-3 py-2.5" style={{ background: c.dark, color: c.onDark }}>
        <span className="flex items-center gap-1.5 text-xs font-bold">{logo ? <img src={`/api/images/${logo}`} alt="" className="h-5 w-5 rounded object-cover" /> : <span className="flex h-5 w-5 items-center justify-center rounded text-[10px]" style={{ background: c.primary, color: c.onPrimary }}>{name.charAt(0)}</span>}{name || "Store"}</span>
        <span className="flex items-center gap-2 text-[10px] opacity-90"><span>Shop</span><span>Offers</span><ShoppingBag className="h-3.5 w-3.5" /></span>
      </div>
      <div className="p-3" style={{ background: c.soft }}>
        <p className="text-sm font-bold leading-tight">{tagline || "Your tagline"}</p>
        <span className="mt-2 inline-block rounded-md px-3 py-1 text-[11px] font-semibold" style={{ background: c.primary, color: c.onPrimary }}>Shop Now</span>
      </div>
      {!small && (
        <div className="flex gap-2 p-3">
          <div className="w-24 overflow-hidden rounded-lg border" style={{ borderColor: c.soft }}>
            <div className="flex aspect-square items-center justify-center text-lg font-semibold opacity-50" style={{ background: c.soft }}>A</div>
            <div className="p-1.5"><p className="text-[10px] font-medium">Product name</p><p className="text-[11px] font-bold">₹1,299</p><span className="mt-1 block rounded px-1 py-0.5 text-center text-[9px] font-semibold" style={{ background: c.primary, color: c.onPrimary }}>Add to cart</span></div>
          </div>
          <div className="flex-1 text-[10px]"><p className="font-semibold">Best Sellers</p><p className="opacity-70">Body text looks like this on your page background.</p></div>
        </div>
      )}
    </div>
  );
}

export function AppearancePage() {
  const { data, loading, error, retry } = useAdmin<Data>("/api/admin/appearance");
  const [v, setV] = React.useState<Vals | null>(null);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [reset, setReset] = React.useState(false);
  const { run, busy } = useAction();
  React.useEffect(() => { if (data && !v) setV(data.values); }, [data, v]);
  if (error) return <><PageHeader title="Appearance" /><Card><ErrorState message={error} onRetry={retry} /></Card></>;
  if (loading || !data || !v) return <><PageHeader title="Appearance" /><div className="grid gap-4 lg:grid-cols-2"><Skeleton className="h-96" /><Skeleton className="h-96" /></div></>;

  const set = (k: keyof Vals, val: string) => setV((p) => ({ ...p!, [k]: val, ...(KEYS.some((x) => x.k === k) ? { preset: "custom" } : {}) }));
  const apply = (key: string) => { const p = data.presets[key]!; setV((s) => ({ ...s!, preset: key, primary: p.primary, onPrimary: p.onPrimary, dark: p.dark, onDark: p.onDark, bg: p.bg, soft: p.soft, text: p.text })); setErrors({}); };
  const checks = checkTheme(v);
  const hexBad = KEYS.some(({ k }) => !HEX.test(v[k]));
  const blocked = hexBad || checks.some((c) => c.ratio < 2.5);
  const dirty = JSON.stringify(v) !== JSON.stringify(data.values);

  const save = async () => {
    if (!v.name.trim()) { setErrors({ name: "Enter the store name." }); return; }
    const r = await run(async () => { try { return await api.put("/api/admin/appearance", v); } catch (e) { setErrors(fieldErrors(e)); throw e; } }, "Saved. The store shows the new look on the next page load.");
    if (r) setErrors({});
  };

  return (
    <>
      <PageHeader title="Appearance" subtitle="Colours, name and logo. Saving changes the live store immediately." actions={<><Button variant="secondary" onClick={() => setReset(true)}><RotateCcw className="h-4 w-4" />Reset to default</Button><Button loading={busy} disabled={blocked || !dirty} onClick={save}>Save changes</Button></>} />
      <section aria-labelledby="pre" className="mb-6">
        <h2 id="pre" className="mb-3 text-lg font-semibold">1. Choose a look</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {Object.entries(data.presets).map(([key, p]) => (
            <button key={key} type="button" onClick={() => apply(key)} aria-pressed={v.preset === key}
              className={cn("rounded-2xl border-2 bg-surface p-3 text-left transition-shadow hover:shadow-card", v.preset === key ? "border-primary shadow-card" : "border-line")}>
              <MiniStore t={p} name={v.name} tagline={v.tagline} small />
              <div className="mt-3 flex items-center gap-2 text-sm font-medium">{v.preset === key && <CheckCircle2 className="h-4 w-4 text-ok" aria-hidden />}{p.label}</div>
              <div className="mt-2 flex gap-1.5">{[p.primary, p.dark, p.soft, p.text].map((c) => <span key={c} className="h-5 w-5 rounded-full border border-line" style={{ background: c }} />)}</div>
            </button>))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Card><CardHeader title="2. Fine-tune colours" subtitle={v.preset === "custom" ? "Custom colours" : "Change any colour to make it your own."} />
            <div className="grid gap-4 p-5 sm:grid-cols-2">{KEYS.map(({ k, label }) => <ColorField key={k} label={label} value={v[k]} onChange={(x) => set(k, x.toUpperCase())} error={errors[k]} />)}</div>
            <div className="border-t border-line p-5"><h3 className="mb-2 text-sm font-semibold">Readability</h3>
              <ul className="space-y-1.5">{checks.map((c) => (
                <li key={c.label} className={cn("flex items-start gap-2 text-sm", c.ratio < 2.5 ? "text-bad" : c.ratio < 4.5 ? "text-warn" : "text-ok")}>
                  {c.ratio >= 4.5 ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />}
                  <span>{c.label}: <b>{c.ratio.toFixed(1)}:1</b> {c.ratio < 2.5 ? "Unreadable. Saving is blocked until you fix it." : c.ratio < 4.5 ? "Hard to read for some people (aim for 4.5:1)." : "Good."}</span></li>))}</ul>
            </div>
          </Card>
          <Card><CardHeader title="3. Store identity" />
            <div className="space-y-4 p-5">
              <Field label="Store name" required error={errors.name}><Input value={v.name} maxLength={60} onChange={(e) => set("name", e.target.value)} /></Field>
              <Field label="Tagline" error={errors.tagline}><Input value={v.tagline} maxLength={140} onChange={(e) => set("tagline", e.target.value)} /></Field>
              <Field label="Announcement bar" hint="Shown above the header. Leave empty to hide it."><Input value={v.announcement} maxLength={160} onChange={(e) => set("announcement", e.target.value)} /></Field>
              <ImagePicker label="Logo" hint={false} value={v.logoAsset || null} onChange={(id) => set("logoAsset", id ?? "")} />
              <p className="text-xs text-muted">A square logo with a clear background works best.</p>
            </div></Card>
        </div>
        <div className="lg:sticky lg:top-20 lg:self-start">
          <Card className="p-4"><h3 className="mb-3 text-sm font-semibold">Live preview</h3>
            <MiniStore t={v} name={v.name} tagline={v.tagline} announcement={v.announcement} logo={v.logoAsset || undefined} />
            <p className="mt-3 text-xs text-muted">Updates as you change colours. Nothing changes in the store until you press Save.</p></Card>
        </div>
      </div>
      <Confirm open={reset} onClose={() => setReset(false)} busy={busy} title="Reset to the default look?" text="Colours, name, tagline, announcement and logo go back to the factory settings. This changes the live store."
        onConfirm={async () => { const r = await run(() => api.del("/api/admin/appearance"), "Reset to default."); if (r) { setV(data.defaults); setReset(false); } }} />
    </>
  );
}
