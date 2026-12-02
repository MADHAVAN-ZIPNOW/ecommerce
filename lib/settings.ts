import { db } from "./db";

/** Colour presets: the three looks designed for this store. The admin can pick one, or set every colour by hand. */
export const PRESETS = {
  "black-gold": { label: "Black + Gold + White (Premium & Stylish)", primary: "#D4A03A", onPrimary: "#111111", dark: "#0B0B0B", onDark: "#FFFFFF", bg: "#FFFFFF", soft: "#F5F4F1", text: "#111111" },
  "navy-orange": { label: "White + Navy Blue + Orange (Trustworthy & Simple)", primary: "#F97316", onPrimary: "#FFFFFF", dark: "#0B3D91", onDark: "#FFFFFF", bg: "#FFFFFF", soft: "#F3F6FB", text: "#0F172A" },
  "green-gray": { label: "White + Green + Dark Gray (Fresh & Modern)", primary: "#1E8E3E", onPrimary: "#FFFFFF", dark: "#2F3633", onDark: "#FFFFFF", bg: "#FFFFFF", soft: "#F1F6F2", text: "#111827" },
} as const;
export type PresetKey = keyof typeof PRESETS;

export const DEFAULTS: Record<string, string> = {
  "store.name": "LuxuryStore",
  "store.tagline": "Premium products. Exceptional quality.",
  "store.announcement": "Free delivery above ₹999",
  "store.email": "",
  "store.phone": "",
  "store.address": "",
  "store.logoAsset": "",
  "theme.preset": "black-gold",
  "theme.primary": PRESETS["black-gold"].primary,
  "theme.onPrimary": PRESETS["black-gold"].onPrimary,
  "theme.dark": PRESETS["black-gold"].dark,
  "theme.onDark": PRESETS["black-gold"].onDark,
  "theme.bg": PRESETS["black-gold"].bg,
  "theme.soft": PRESETS["black-gold"].soft,
  "theme.text": PRESETS["black-gold"].text,
  "shipping.freeAbove": "99900",
  "shipping.fee": "7900",
  "cod.enabled": "on",
  "social.instagram": "",
  "social.facebook": "",
  "social.x": "",
  "social.youtube": "",
  "home.categoriesTitle": "Shop by Category",
  "home.bestSellersTitle": "Best Sellers",
  "returns.days": "7",
};

let cache: { at: number; map: Record<string, string> } | null = null;

export async function getSettings(): Promise<Record<string, string>> {
  if (cache && Date.now() - cache.at < 15_000) return cache.map;
  const rows = await db.setting.findMany().catch(() => []);
  const map = { ...DEFAULTS };
  for (const r of rows) map[r.key] = r.value;
  cache = { at: Date.now(), map };
  return map;
}
export function clearSettingsCache() { cache = null; }

export async function saveSettings(values: Record<string, string>) {
  for (const [key, value] of Object.entries(values)) {
    if (!(key in DEFAULTS)) continue;
    await db.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
  }
  clearSettingsCache();
}

/** The CSS variables for the theme, ready to put in a <style> tag. Colours are checked, so a bad value can never break the page. */
const HEX = /^#[0-9a-fA-F]{6}$/;
export function themeCss(s: Record<string, string>): string {
  const pick = (k: string, d: string) => (HEX.test(s[k] ?? "") ? s[k]! : d);
  const d = PRESETS["black-gold"];
  return `:root{--primary:${pick("theme.primary", d.primary)};--on-primary:${pick("theme.onPrimary", d.onPrimary)};--dark:${pick("theme.dark", d.dark)};--on-dark:${pick("theme.onDark", d.onDark)};--bg:${pick("theme.bg", d.bg)};--soft:${pick("theme.soft", d.soft)};--text:${pick("theme.text", d.text)};}`;
}
