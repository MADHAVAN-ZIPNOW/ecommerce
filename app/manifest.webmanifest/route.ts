import { NextResponse } from "next/server";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

/** The web app manifest: what makes the store installable on a phone ("Add to Home screen"). Name and colours follow the admin's settings. */
export async function GET() {
  const s = await getSettings();
  return NextResponse.json({
    name: s["store.name"], short_name: (s["store.name"] ?? "Store").slice(0, 12), description: s["store.tagline"],
    start_url: "/", scope: "/", display: "standalone", orientation: "portrait", background_color: s["theme.dark"], theme_color: s["theme.dark"], lang: "en-IN",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [{ name: "Shop", url: "/shop" }, { name: "My cart", url: "/cart" }, { name: "My orders", url: "/account/orders" }],
  }, { headers: { "Content-Type": "application/manifest+json", "Cache-Control": "public, max-age=300" } });
}
