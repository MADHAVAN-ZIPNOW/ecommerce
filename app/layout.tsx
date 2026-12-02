import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { getSettings, themeCss } from "@/lib/settings";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    title: { default: `${s["store.name"]} | ${s["store.tagline"]}`, template: `%s · ${s["store.name"]}` },
    description: s["store.tagline"],
    manifest: "/manifest.webmanifest",
    appleWebApp: { capable: true, title: s["store.name"], statusBarStyle: "black-translucent" },
    icons: { icon: "/icon.svg", apple: "/icons/icon-192.png" },
  };
}
export async function generateViewport(): Promise<Viewport> {
  const s = await getSettings();
  return { themeColor: s["theme.dark"], width: "device-width", initialScale: 1, viewportFit: "cover" };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  return (
    <html lang="en" className={`${geist.variable} h-full antialiased`}>
      <head><style dangerouslySetInnerHTML={{ __html: themeCss(s) }} /></head>
      <body className="min-h-full"><Providers>{children}</Providers></body>
    </html>
  );
}
