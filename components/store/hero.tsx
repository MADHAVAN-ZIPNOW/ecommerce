"use client";
import * as React from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type HeroSlide = { id: string; title: string; subtitle: string; cta: string; href: string; assetId: string | null };

/** The big black banner at the top of the home page: headline, gold button and a picture. Several banners rotate by themselves. */
export function Hero({ slides, fallbackTitle, fallbackSubtitle }: { slides: HeroSlide[]; fallbackTitle: string; fallbackSubtitle: string }) {
  const list: HeroSlide[] = slides.length ? slides : [{ id: "default", title: fallbackTitle, subtitle: fallbackSubtitle, cta: "Shop Now", href: "/shop", assetId: null }];
  const [i, setI] = React.useState(0);
  const [pause, setPause] = React.useState(false);
  React.useEffect(() => {
    if (pause || list.length < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % list.length), 6000);
    return () => clearInterval(t);
  }, [pause, list.length]);
  const s = list[i % list.length]!;
  return (
    <section aria-label="Featured" className="bg-dark text-on-dark" onMouseEnter={() => setPause(true)} onMouseLeave={() => setPause(false)}>
      <div className="relative mx-auto grid max-w-7xl items-center gap-6 overflow-hidden px-4 py-10 sm:px-6 md:min-h-[380px] md:grid-cols-2 md:py-14">
        <div className="relative z-10 fade-up" key={s.id}>
          <span className="mb-4 block h-1 w-14 rounded-full bg-primary" aria-hidden />
          <h1 className="max-w-lg text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl">{s.title}</h1>
          {s.subtitle && <p className="mt-4 max-w-md text-base text-on-dark/75">{s.subtitle}</p>}
          <Link href={s.href} className="mt-7 inline-flex h-12 items-center gap-2 rounded-lg bg-primary px-7 text-sm font-semibold text-on-primary shadow-lg transition-all hover:brightness-95 active:scale-[0.98]">{s.cta}<ArrowRight className="h-4 w-4" aria-hidden /></Link>
        </div>
        <div className="relative flex h-56 items-center justify-center md:h-[320px]" aria-hidden={!s.assetId}>
          {s.assetId ? (
            <div className="relative flex h-full w-full items-center justify-center" key={s.id}>
              <span className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--primary)_38%,transparent),transparent_72%)]" aria-hidden />
              <span className="pointer-events-none absolute h-[88%] w-[60%] rotate-3 rounded-[2rem] border border-primary/50" aria-hidden />
              <img src={`/api/images/${s.assetId}`} alt="" className="fade-up relative z-10 max-h-full max-w-[78%] rounded-2xl object-contain shadow-[0_0_0_1px_color-mix(in_srgb,var(--primary)_70%,transparent),0_24px_60px_-12px_color-mix(in_srgb,var(--primary)_45%,black)]" />
            </div>
          )
            : <div className="relative h-56 w-56 md:h-72 md:w-72">
                <span className="absolute inset-0 rounded-full border border-primary/40" /><span className="absolute inset-6 rounded-full border border-primary/60" />
                <span className="absolute inset-12 rounded-full bg-gradient-to-br from-primary to-primary/40 opacity-90 blur-[1px]" />
              </div>}
        </div>
        {list.length > 1 && (
          <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2" role="group" aria-label="Banner controls">
            <button onClick={() => setI((i - 1 + list.length) % list.length)} aria-label="Previous banner" className="rounded-full p-1 hover:bg-on-dark/10"><ChevronLeft className="h-5 w-5" /></button>
            {list.map((_, k) => <button key={k} onClick={() => setI(k)} aria-label={`Banner ${k + 1}`} aria-current={k === i} className={cn("h-1.5 rounded-full transition-all", k === i ? "w-6 bg-primary" : "w-1.5 bg-on-dark/40")} />)}
            <button onClick={() => setI((i + 1) % list.length)} aria-label="Next banner" className="rounded-full p-1 hover:bg-on-dark/10"><ChevronRight className="h-5 w-5" /></button>
          </div>
        )}
      </div>
    </section>
  );
}
