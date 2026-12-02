import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format } from "date-fns";

export const cn = (...i: ClassValue[]) => twMerge(clsx(i));

/** Money is kept in paise. Shows it as rupees, e.g. 129900 becomes ₹1,299 (and ₹1,299.50 when there are paise). */
export function rupees(paise: number): string {
  const r = paise / 100;
  return "₹" + new Intl.NumberFormat("en-IN", { minimumFractionDigits: Number.isInteger(r) ? 0 : 2, maximumFractionDigits: 2 }).format(r);
}
/** "1299" or "1299.5" typed by the admin becomes paise. */
export function toPaise(v: string | number): number {
  const n = typeof v === "number" ? v : parseFloat(String(v).replace(/[₹,\s]/g, ""));
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}
export const fromPaise = (p: number) => (p % 100 === 0 ? String(p / 100) : (p / 100).toFixed(2));
export const percentOff = (price: number, compare?: number | null) => (compare && compare > price ? Math.round(((compare - price) / compare) * 100) : 0);
export const fmtDate = (d: Date | string | number, f = "dd MMM yyyy") => format(new Date(d), f);
export const fmtDateTime = (d: Date | string | number) => format(new Date(d), "dd MMM yyyy, hh:mm a");
export const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "item";
export const initials = (n: string) => n.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join("");
export function toCsv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]!);
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
}

/** A stable colour for an avatar, from a name. */
export function avatarHue(name: string) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
}
