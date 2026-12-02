"use client";
import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** Big picture + thumbnails. Arrow keys and swipe change the picture; on desktop the picture zooms under the mouse. */
export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [i, setI] = React.useState(0);
  const [zoom, setZoom] = React.useState<{ x: number; y: number } | null>(null);
  const touch = React.useRef<number | null>(null);
  const n = images.length;
  const go = (d: number) => setI((c) => (c + d + n) % n);
  if (n === 0) {
    return <div className="flex aspect-square items-center justify-center rounded-2xl bg-soft text-6xl font-semibold text-muted/40" aria-label="No picture available" role="img">{name.slice(0, 1)}</div>;
  }
  return (
    <div className="space-y-3" role="group" aria-roledescription="carousel" aria-label={`${name} pictures`}>
      <div
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); } else if (e.key === "ArrowRight") { e.preventDefault(); go(1); } }}
        onTouchStart={(e) => { touch.current = e.touches[0]!.clientX; }}
        onTouchEnd={(e) => { if (touch.current == null || n < 2) return; const dx = e.changedTouches[0]!.clientX - touch.current; touch.current = null; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); }}
        onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }); }}
        onMouseLeave={() => setZoom(null)}
        aria-label={`Picture ${i + 1} of ${n}. Use the left and right arrow keys to change.`}
        className="group relative aspect-square cursor-zoom-in overflow-hidden rounded-2xl border border-line bg-soft"
      >
        <img src={`/api/images/${images[i]}`} alt={`${name}, picture ${i + 1}`} draggable={false}
          style={zoom ? { transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
          className={cn("h-full w-full select-none object-cover transition-transform duration-200", zoom && "md:scale-[2]")} />
        {n > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label="Previous picture" className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-bg/90 shadow opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100"><ChevronLeft className="h-5 w-5" /></button>
            <button type="button" onClick={() => go(1)} aria-label="Next picture" className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-bg/90 shadow opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100"><ChevronRight className="h-5 w-5" /></button>
            <span className="absolute bottom-3 right-3 rounded-full bg-dark/80 px-2.5 py-1 text-[11px] font-medium text-on-dark md:hidden" aria-hidden>{i + 1} / {n}</span>
          </>
        )}
      </div>
      {n > 1 && (
        <ul className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
          {images.map((id, k) => (
            <li key={id + k} className="shrink-0">
              <button type="button" onClick={() => setI(k)} aria-label={`Show picture ${k + 1}`} aria-current={k === i}
                className={cn("h-16 w-16 overflow-hidden rounded-xl border-2 bg-soft sm:h-20 sm:w-20", k === i ? "border-primary" : "border-transparent hover:border-line")}>
                <img src={`/api/images/${id}`} alt="" loading="lazy" className="h-full w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
