"use client";
import * as React from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Headphones, PackageCheck, ShieldCheck, Sparkles } from "lucide-react";
import { cn, rupees } from "@/lib/utils";

export type HeroSlide = { id: string; title: string; subtitle: string; cta: string; href: string; assetId: string | null };
export type HeroProduct = { id: string; slug: string; name: string; price: number; image: string | null };

const PERKS = [
  { icon: PackageCheck, label: "Fast delivery" },
  { icon: ShieldCheck, label: "Secure payments" },
  { icon: Headphones, label: "Real support" },
];

/** Splits a headline so its last word can be shown in gold. */
function GoldTitle({ text }: { text: string }) {
  const words = text.trim().split(/\s+/);
  const gold = "bg-gradient-to-r from-primary to-[color-mix(in_srgb,var(--primary)_55%,white)] bg-clip-text text-transparent";
  if (words.length < 2) return <span className={gold}>{text}</span>;
  const last = words.pop()!;
  return <>{words.join(" ")} <span className={gold}>{last}</span></>;
}

/**
 * The big black banner at the top of the home page. It is never empty: a gold glow and a fine pattern in the background, the headline with its last word in gold,
 * quick perks, floating cards with the store's real products, and a scrolling gold ticker along the bottom. Several banners rotate by themselves.
 */
export function Hero({ slides, fallbackTitle, fallbackSubtitle, storeName, featured, ticker }: { slides: HeroSlide[]; fallbackTitle: string; fallbackSubtitle: string; storeName: string; featured: HeroProduct[]; ticker: string[] }) {
  const list: HeroSlide[] = slides.length ? slides : [{ id: "default", title: fallbackTitle, subtitle: fallbackSubtitle, cta: "Shop Now", href: "/shop", assetId: null }];
  const [i, setI] = React.useState(0);
  const [pause, setPause] = React.useState(false);
  React.useEffect(() => {
    if (pause || list.length < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % list.length), 6000);
    return () => clearInterval(t);
  }, [pause, list.length]);
  const s = list[i % list.length]!;
  const items = ticker.filter(Boolean);

  return (
    <section aria-label="Featured" className="relative isolate overflow-hidden bg-dark text-on-dark" onMouseEnter={() => setPause(true)} onMouseLeave={() => setPause(false)}>
      {/* background: a gold glow, a fine grid that fades out, and two thin gold arcs */}
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
        <div className="absolute inset-0 bg-[radial-gradient(60rem_34rem_at_85%_-8%,color-mix(in_srgb,var(--primary)_30%,transparent),transparent_62%),radial-gradient(40rem_24rem_at_-5%_110%,color-mix(in_srgb,var(--primary)_16%,transparent),transparent_60%)]" />
        <div className="absolute inset-0 opacity-[0.18] [background-image:linear-gradient(to_right,var(--on-dark)_1px,transparent_1px),linear-gradient(to_bottom,var(--on-dark)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_at_70%_40%,black,transparent_70%)]" />
        <span className="absolute -right-24 -top-24 h-[28rem] w-[28rem] rounded-full border border-primary/25" />
        <span className="absolute -bottom-40 left-[38%] h-[26rem] w-[26rem] rounded-full border border-primary/15" />
      </div>

      <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.05fr_0.95fr] md:py-14 lg:py-16">
        <div className="fade-up relative z-10 min-w-0" key={s.id}>
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
            <Sparkles className="h-3.5 w-3.5" aria-hidden />{storeName}
          </span>
          <h1 className="mt-5 max-w-xl text-4xl font-bold leading-[1.06] tracking-tight sm:text-5xl lg:text-6xl"><GoldTitle text={s.title} /></h1>
          {s.subtitle && <p className="mt-4 max-w-md text-base text-on-dark/75 sm:text-lg">{s.subtitle}</p>}
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link href={s.href} className="inline-flex h-12 items-center gap-2 rounded-lg bg-primary px-7 text-sm font-semibold text-on-primary shadow-[0_10px_30px_-10px_var(--primary)] transition-all hover:brightness-95 active:scale-[0.98]">{s.cta}<ArrowRight className="h-4 w-4" aria-hidden /></Link>
            <Link href="/offers" className="inline-flex h-12 items-center rounded-lg border border-on-dark/25 px-6 text-sm font-semibold transition-colors hover:border-primary hover:text-primary">View offers</Link>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-3 border-t border-on-dark/10 pt-5 text-sm text-on-dark/80">
            {PERKS.map((p) => <li key={p.label} className="flex items-center gap-2"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/15 text-primary"><p.icon className="h-4 w-4" aria-hidden /></span>{p.label}</li>)}
          </ul>
        </div>

        {/* the stage: the banner picture (or gold rings) with floating cards of real products */}
        <div className="relative mx-auto flex h-[22rem] w-full max-w-md items-center justify-center md:h-[26rem] md:max-w-none">
          <span className="pointer-events-none absolute inset-4 rounded-full bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--primary)_36%,transparent),transparent_72%)]" aria-hidden />
          <span className="pointer-events-none absolute h-[82%] w-[56%] rotate-3 rounded-[2rem] border border-primary/45" aria-hidden />
          {s.assetId ? (
            <img key={s.id} src={`/api/images/${s.assetId}`} alt="" className="fade-up relative z-10 max-h-[88%] max-w-[72%] rounded-2xl object-contain shadow-[0_0_0_1px_color-mix(in_srgb,var(--primary)_70%,transparent),0_28px_70px_-14px_color-mix(in_srgb,var(--primary)_50%,black)]" />
          ) : (
            <div className="relative z-10 h-64 w-64 md:h-80 md:w-80" aria-hidden>
              <span className="absolute inset-0 rounded-full border border-primary/40" /><span className="absolute inset-8 rounded-full border border-primary/60" />
              <span className="absolute inset-16 rounded-full bg-gradient-to-br from-primary to-primary/30" />
            </div>
          )}
          {featured.slice(0, 2).map((p, k) => (
            <Link key={p.id} href={`/product/${p.slug}`} aria-label={`${p.name}, ${rupees(p.price)}`}
              className={cn("absolute z-20 flex w-52 items-center gap-3 rounded-2xl border border-on-dark/15 bg-on-dark/10 p-2.5 pr-4 shadow-2xl backdrop-blur-md transition-transform hover:-translate-y-1 max-sm:w-44",
                k === 0 ? "-left-1 bottom-6 sm:left-0 md:-left-4" : "right-0 top-4 md:-right-2")}>
              <span className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-soft">{p.image ? <img src={`/api/images/${p.image}`} alt="" className="h-full w-full object-cover" /> : null}</span>
              <span className="min-w-0 text-left"><span className="block truncate text-xs font-semibold">{p.name}</span><span className="block text-sm font-bold text-primary">{rupees(p.price)}</span></span>
            </Link>
          ))}
        </div>
      </div>

      {list.length > 1 && (
        <div className="relative z-10 flex items-center justify-center gap-2 pb-5" role="group" aria-label="Banner controls">
          <button onClick={() => setI((i - 1 + list.length) % list.length)} aria-label="Previous banner" className="rounded-full p-1 hover:bg-on-dark/10"><ChevronLeft className="h-5 w-5" /></button>
          {list.map((_, k) => <button key={k} onClick={() => setI(k)} aria-label={`Banner ${k + 1}`} aria-current={k === i} className={cn("h-1.5 rounded-full transition-all", k === i ? "w-6 bg-primary" : "w-1.5 bg-on-dark/40")} />)}
          <button onClick={() => setI((i + 1) % list.length)} aria-label="Next banner" className="rounded-full p-1 hover:bg-on-dark/10"><ChevronRight className="h-5 w-5" /></button>
        </div>
      )}

      {/* a slow gold ticker along the bottom */}
      {items.length > 0 && (
        <div className="relative overflow-hidden border-t border-primary/30 bg-black/40 py-3" aria-hidden>
          <div className="flex w-max animate-[marquee_38s_linear_infinite] gap-10 whitespace-nowrap text-xs font-semibold uppercase tracking-[0.22em] text-primary motion-reduce:animate-none">
            {[...items, ...items, ...items, ...items].map((t, k) => <span key={k} className="flex items-center gap-10">{t}<span className="text-on-dark/30">✦</span></span>)}
          </div>
        </div>
      )}
    </section>
  );
}
