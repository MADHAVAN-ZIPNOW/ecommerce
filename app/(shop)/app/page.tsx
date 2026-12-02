import type { Metadata } from "next";
import { Download, ShieldCheck, Smartphone } from "lucide-react";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Get the app" };
export const dynamic = "force-dynamic";

export default async function GetTheApp() {
  const s = await getSettings();
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="rounded-3xl bg-dark p-7 text-on-dark sm:p-10">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-on-primary"><Smartphone className="h-7 w-7" aria-hidden /></span>
        <h1 className="mt-5 text-3xl font-bold tracking-tight">{s["store.name"]} for Android</h1>
        <p className="mt-2 max-w-md text-on-dark/75">Shop faster with the app: it opens full screen, remembers your cart, and keeps your order updates one tap away.</p>
        <a href="/app/LuxuryStore.apk" download className="mt-6 inline-flex h-12 items-center gap-2 rounded-lg bg-primary px-7 text-sm font-semibold text-on-primary shadow-[0_10px_30px_-10px_var(--primary)] hover:brightness-95"><Download className="h-4 w-4" aria-hidden />Download the Android app (APK)</a>
        <p className="mt-3 text-xs text-on-dark/60">For most phones. On an older phone that cannot install it, use <a href="/app/LuxuryStore-older-phones.apk" download className="underline">the version for older phones</a>.</p>
      </div>
      <ol className="mt-8 space-y-4">
        {[["Download", "Open this page on your Android phone and tap the download button."], ["Allow the install", "Your phone may ask to allow installs from this browser. Tap Settings, switch it on, and go back."], ["Open the app", "Tap the downloaded file, choose Install, then Open. Sign in or shop as a guest."]].map(([t, d], i) => (
          <li key={t} className="flex gap-4 rounded-2xl border border-line p-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary font-bold text-on-primary">{i + 1}</span>
            <span><b className="block">{t}</b><span className="text-sm text-muted">{d}</span></span>
          </li>
        ))}
      </ol>
      <p className="mt-6 flex items-start gap-2 rounded-2xl bg-soft p-4 text-sm text-muted"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />The app is the same store as this website, so prices, products and orders are always up to date. On an iPhone, open the website in Safari and use Share, then Add to Home Screen.</p>
    </div>
  );
}
