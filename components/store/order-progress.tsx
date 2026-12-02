import { Check, PackageCheck, Truck, XCircle, ClipboardCheck, ShoppingBag } from "lucide-react";
import { cn, fmtDateTime } from "@/lib/utils";

export const STAGES = [
  { key: "PLACED", label: "Order placed", short: "Placed", icon: ShoppingBag },
  { key: "CONFIRMED", label: "Confirmed", short: "Confirmed", icon: ClipboardCheck },
  { key: "SHIPPED", label: "Shipped", short: "Shipped", icon: Truck },
  { key: "DELIVERED", label: "Delivered", short: "Delivered", icon: PackageCheck },
] as const;

export const NEXT_STEP: Record<string, { to: string; label: string } | undefined> = {
  PLACED: { to: "CONFIRMED", label: "Confirm order" },
  CONFIRMED: { to: "SHIPPED", label: "Mark as shipped" },
  SHIPPED: { to: "DELIVERED", label: "Mark as delivered" },
};

type Ev = { status: string; createdAt: string };

/** When each stage was reached (the first time the order entered it). */
const timesOf = (events?: Ev[]) => {
  const m = new Map<string, string>();
  for (const e of events ?? []) if (!m.has(e.status)) m.set(e.status, e.createdAt);
  return m;
};

/**
 * The order tracker: Placed → Confirmed → Shipped → Delivered. Finished steps are gold with a tick, the step the order is at now pulses, the rest are grey.
 * `compact` is a thin bar for lists; the full version is a stepper (horizontal on a laptop, vertical on a phone) with the time of each step.
 * A cancelled or returned order shows a clear red state instead.
 */
export function OrderProgress({ status, events, compact }: { status: string; events?: Ev[]; compact?: boolean }) {
  const times = timesOf(events);
  const closed = status === "CANCELLED" || status === "RETURNED";
  const current = Math.max(0, STAGES.findIndex((s) => s.key === status));

  if (closed) {
    const when = times.get(status);
    return compact ? (
      <div className="flex items-center gap-2 text-xs font-medium text-bad"><XCircle className="h-4 w-4" aria-hidden />{status === "CANCELLED" ? "Cancelled" : "Returned"}</div>
    ) : (
      <div role="status" className="flex items-center gap-3 rounded-2xl border border-bad/30 bg-bad/5 p-4 text-bad">
        <XCircle className="h-7 w-7 shrink-0" aria-hidden />
        <div><p className="font-semibold">{status === "CANCELLED" ? "This order was cancelled" : "This order was returned"}</p>{when && <p className="text-sm opacity-80">{fmtDateTime(when)}</p>}</div>
      </div>
    );
  }

  if (compact) {
    return (
      <div className="min-w-[8rem]" role="img" aria-label={`Order status: ${STAGES[current]!.label}`}>
        <div className="flex gap-1">{STAGES.map((s, i) => <span key={s.key} className={cn("h-1.5 flex-1 rounded-full", i <= current ? "bg-primary" : "bg-line", i === current && status !== "DELIVERED" && "animate-pulse")} />)}</div>
        <p className="mt-1 text-xs font-medium text-muted">{STAGES[current]!.short}<span className="text-muted/70"> · step {current + 1} of {STAGES.length}</span></p>
      </div>
    );
  }

  return (
    <ol className="flex flex-col sm:flex-row" aria-label="Order progress">
      {STAGES.map((s, i) => {
        const done = i < current || status === "DELIVERED";
        const now = i === current && status !== "DELIVERED";
        const t = times.get(s.key);
        return (
          <li key={s.key} className="relative flex flex-1 gap-3 pb-7 last:pb-0 sm:flex-col sm:items-center sm:gap-2 sm:pb-0 sm:text-center" aria-current={now ? "step" : undefined}>
            {i < STAGES.length - 1 && <span className={cn("absolute left-[19px] top-10 h-[calc(100%-2.5rem)] w-1 rounded sm:left-1/2 sm:top-[19px] sm:h-1 sm:w-full", i < current || status === "DELIVERED" ? "bg-primary" : "bg-line")} aria-hidden />}
            <span className={cn("relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
              done ? "border-primary bg-primary text-on-primary" : now ? "border-primary bg-bg text-primary ring-4 ring-primary/25" : "border-line bg-bg text-muted")}>
              {done ? <Check className="h-5 w-5" aria-hidden /> : <s.icon className={cn("h-5 w-5", now && "animate-pulse")} aria-hidden />}
            </span>
            <span className="min-w-0 sm:px-1">
              <span className={cn("block text-sm font-semibold", !done && !now && "text-muted")}>{s.label}</span>
              <span className="block text-xs text-muted">{t ? fmtDateTime(t) : now ? "In progress" : done ? "Done" : "Waiting"}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
