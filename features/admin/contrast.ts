/** WCAG contrast helpers, shared by the Appearance page (live warnings) and the server (blocks unreadable colours). */
export const HEX = /^#[0-9a-fA-F]{6}$/;
const chan = (v: number) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
export function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * chan((n >> 16) & 255) + 0.7152 * chan((n >> 8) & 255) + 0.0722 * chan(n & 255);
}
export function contrastRatio(a: string, b: string): number {
  if (!HEX.test(a) || !HEX.test(b)) return 21;
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x! + 0.05) / (y! + 0.05);
}
export type ThemeKey = "primary" | "onPrimary" | "dark" | "onDark" | "bg" | "soft" | "text";
/** The pairs that must stay readable: [text colour, background colour, what it is]. */
export const PAIRS: [ThemeKey, ThemeKey, string][] = [
  ["text", "bg", "Page text on page background"],
  ["text", "soft", "Page text on soft panels"],
  ["onPrimary", "primary", "Button text on button colour"],
  ["onDark", "dark", "Header text on header colour"],
];
export function checkTheme(t: Record<ThemeKey, string>) {
  return PAIRS.map(([fg, bg, label]) => ({ fg, bg, label, ratio: contrastRatio(t[fg], t[bg]) }));
}
