import type { z } from "zod";
import { audit, badRequest, route } from "@/lib/api";
import { DEFAULTS, getSettings, PRESETS, saveSettings } from "@/lib/settings";
import { appearanceSchema } from "@/features/admin/schemas";
import { themeProblems } from "@/server/admin";

export const dynamic = "force-dynamic";

const read = (s: Record<string, string>) => ({
  preset: s["theme.preset"]!, primary: s["theme.primary"]!, onPrimary: s["theme.onPrimary"]!, dark: s["theme.dark"]!, onDark: s["theme.onDark"]!,
  bg: s["theme.bg"]!, soft: s["theme.soft"]!, text: s["theme.text"]!, name: s["store.name"]!, tagline: s["store.tagline"]!,
  announcement: s["store.announcement"]!, logoAsset: s["store.logoAsset"]!,
});

export const GET = route({ auth: "admin" }, async () => ({ values: read(await getSettings()), presets: PRESETS, defaults: read(DEFAULTS) }));

export const PUT = route<z.infer<typeof appearanceSchema>>({ auth: "admin", body: appearanceSchema }, async ({ user, body }) => {
  const problems = themeProblems({ primary: body.primary, onPrimary: body.onPrimary, dark: body.dark, onDark: body.onDark, bg: body.bg, soft: body.soft, text: body.text });
  if (Object.keys(problems).length) {
    const fields = Object.fromEntries(Object.entries(problems).map(([k, v]) => [k.replace("theme.", ""), v]));
    throw badRequest("Some colours are hard to read. Please adjust them.", fields);
  }
  await saveSettings({
    "theme.preset": body.preset, "theme.primary": body.primary.toUpperCase(), "theme.onPrimary": body.onPrimary.toUpperCase(), "theme.dark": body.dark.toUpperCase(),
    "theme.onDark": body.onDark.toUpperCase(), "theme.bg": body.bg.toUpperCase(), "theme.soft": body.soft.toUpperCase(), "theme.text": body.text.toUpperCase(),
    "store.name": body.name, "store.tagline": body.tagline, "store.announcement": body.announcement, "store.logoAsset": body.logoAsset,
  });
  await audit(user, "appearance.save", "Settings", "appearance", `preset ${body.preset}, primary ${body.primary}, dark ${body.dark}, name ${body.name}`);
  return { ok: true };
});

/** Back to the factory look. */
export const DELETE = route({ auth: "admin" }, async ({ user }) => {
  const d = read(DEFAULTS);
  await saveSettings({
    "theme.preset": d.preset, "theme.primary": d.primary, "theme.onPrimary": d.onPrimary, "theme.dark": d.dark, "theme.onDark": d.onDark, "theme.bg": d.bg, "theme.soft": d.soft, "theme.text": d.text,
    "store.name": d.name, "store.tagline": d.tagline, "store.announcement": d.announcement, "store.logoAsset": "",
  });
  await audit(user, "appearance.save", "Settings", "appearance", "reset to defaults");
  return { ok: true };
});
