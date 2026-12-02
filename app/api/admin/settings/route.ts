import type { z } from "zod";
import { audit, route } from "@/lib/api";
import { getSettings, saveSettings } from "@/lib/settings";
import { mailMode } from "@/lib/mail";
import { settingsSchema } from "@/features/admin/schemas";

export const dynamic = "force-dynamic";

export const GET = route({ auth: "admin" }, async () => {
  const s = await getSettings();
  return {
    values: {
      email: s["store.email"], phone: s["store.phone"], address: s["store.address"], instagram: s["social.instagram"], facebook: s["social.facebook"], x: s["social.x"], youtube: s["social.youtube"],
      freeAbove: Number(s["shipping.freeAbove"]) || 0, fee: Number(s["shipping.fee"]) || 0, cod: s["cod.enabled"] === "on", returnDays: Number(s["returns.days"]) || 0,
      categoriesTitle: s["home.categoriesTitle"], bestSellersTitle: s["home.bestSellersTitle"],
    },
    // only whether things are configured, never the secrets
    payments: { razorpay: !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) },
    mail: { mode: mailMode(), override: !!process.env.MAIL_TO_OVERRIDE },
  };
});

export const PUT = route<z.infer<typeof settingsSchema>>({ auth: "admin", body: settingsSchema }, async ({ user, body: b }) => {
  await saveSettings({
    "store.email": b.email, "store.phone": b.phone, "store.address": b.address, "social.instagram": b.instagram, "social.facebook": b.facebook, "social.x": b.x, "social.youtube": b.youtube,
    "shipping.freeAbove": String(b.freeAbove), "shipping.fee": String(b.fee), "cod.enabled": b.cod ? "on" : "off", "returns.days": String(b.returnDays),
    "home.categoriesTitle": b.categoriesTitle, "home.bestSellersTitle": b.bestSellersTitle,
  });
  await audit(user, "settings.save", "Settings", "store", `shipping fee ${b.fee}, free above ${b.freeAbove}, COD ${b.cod ? "on" : "off"}, returns ${b.returnDays} days`);
  return { ok: true };
});
