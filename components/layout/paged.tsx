"use client";
import * as React from "react";
import { usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const GAP = 48;   // space between two pages (never visible: the window shows exactly one page)

/**
 * No page ever scrolls. Every screen is a row of full-screen pages: whatever does not fit goes to the next page, and the Previous / Next buttons at the bottom
 * (or the arrow keys, or a swipe on a phone) move between them, with a smooth slide. It uses CSS multi-column layout, so every screen works without being
 * rewritten. Cards, list items and table rows are never cut in half, and a section marked `.page` always starts on its own page (see globals.css).
 */
export function Paged({ children, className, barClassName }: { children: React.ReactNode; className?: string; barClassName?: string }) {
  const pathname = usePathname();
  const frame = React.useRef<HTMLDivElement>(null);
  const strip = React.useRef<HTMLDivElement>(null);
  const [height, setHeight] = React.useState(0);
  const [page, setPage] = React.useState(0);
  const [pages, setPages] = React.useState(1);
  const touch = React.useRef<{ x: number; y: number } | null>(null);

  const goTo = React.useCallback((n: number, smooth = true) => {
    const el = strip.current;
    if (!el) return;
    el.scrollTo({ left: Math.max(0, n) * (el.clientWidth + GAP), behavior: smooth ? "smooth" : "instant" });
  }, []);

  const measure = React.useCallback(() => {
    const f = frame.current, el = strip.current;
    if (!f || !el) return;
    const h = f.clientHeight;
    setHeight((old) => (Math.abs(old - h) > 1 ? h : old));
    const w = el.clientWidth;
    if (w > 0) {
      const n = Math.max(1, Math.round((el.scrollWidth + GAP) / (w + GAP)));
      setPages(n);
      const current = Math.round(el.scrollLeft / (w + GAP));
      setPage(Math.min(current, n - 1));
      if (current > n - 1) goTo(n - 1, false);
    }
  }, [goTo]);

  React.useEffect(() => {
    measure();
    const t = setInterval(measure, 350);              // content changes as data loads, tabs switch and lists grow
    window.addEventListener("resize", measure);
    return () => { clearInterval(t); window.removeEventListener("resize", measure); };
  }, [measure]);

  React.useEffect(() => { goTo(0, false); setPage(0); }, [pathname, goTo]);   // a new screen starts on its first page

  React.useEffect(() => {                                                      // keyboard: arrows (not while typing or while a dialog is open)
    const k = (e: KeyboardEvent) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const t = e.target as HTMLElement | null;
      if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
      if (document.querySelector('[role="dialog"]')) return;
      setPage((p) => { const n = Math.min(pages - 1, Math.max(0, p + (e.key === "ArrowRight" ? 1 : -1))); goTo(n); return n; });
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [pages, goTo]);

  const move = (d: number) => { const n = Math.min(pages - 1, Math.max(0, page + d)); setPage(n); goTo(n); };

  return (
    <div className={cn("flex min-h-0 flex-1 flex-col", className)}>
      <div ref={frame} className="min-h-0 flex-1">
        <div
          ref={strip}
          className="paged"
          style={{ height: height > 0 ? height : "60dvh", ["--page-h" as string]: `${Math.max(0, (height > 0 ? height : 400) - 2)}px` }}
          onScroll={(e) => { const el = e.currentTarget; const n = Math.round(el.scrollLeft / (el.clientWidth + GAP)); setPage((p) => (p === n ? p : n)); }}
          onTouchStart={(e) => { const t = e.touches[0]!; touch.current = { x: t.clientX, y: t.clientY }; }}
          onTouchEnd={(e) => {
            const s = touch.current; touch.current = null;
            if (!s) return;
            const t = e.changedTouches[0]!;
            const dx = t.clientX - s.x, dy = t.clientY - s.y;
            if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) move(dx < 0 ? 1 : -1);
          }}
        >
          {children}
        </div>
      </div>
      <nav aria-label="Page navigation" className={cn("flex h-14 shrink-0 items-center justify-between gap-3 border-t border-line bg-bg px-3 sm:h-16 sm:px-6 print:hidden", barClassName)}>
        <button onClick={() => move(-1)} disabled={page <= 0} aria-label="Previous page"
          className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-line bg-bg px-3 text-sm font-medium transition-all hover:bg-soft active:scale-[0.97] disabled:pointer-events-none disabled:opacity-35 sm:px-4">
          <ChevronLeft className="h-4 w-4" aria-hidden /><span className="hidden sm:inline">Previous</span>
        </button>
        <div className="flex items-center gap-2" role="group" aria-label="Pages">
          {pages <= 9 && Array.from({ length: pages }, (_, i) => (
            <button key={i} onClick={() => { setPage(i); goTo(i); }} aria-label={`Go to page ${i + 1}`} aria-current={i === page}
              className={cn("h-2.5 rounded-full transition-all duration-300", i === page ? "w-7 bg-primary" : "w-2.5 bg-line hover:bg-muted")} />
          ))}
          <span className="ml-1 text-xs font-medium tabular-nums text-muted" aria-live="polite">{Math.min(page + 1, pages)} / {pages}</span>
        </div>
        <button onClick={() => move(1)} disabled={page >= pages - 1} aria-label="Next page"
          className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-semibold text-on-primary shadow-sm transition-all hover:brightness-95 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-35 sm:px-4">
          <span className="hidden sm:inline">Next</span><ChevronRight className="h-4 w-4" aria-hidden />
        </button>
      </nav>
    </div>
  );
}
