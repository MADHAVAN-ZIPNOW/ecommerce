"use client";
import * as React from "react";
import { Download, Share, X } from "lucide-react";

type Prompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/** Registers the service worker, and offers "Install the app" on phones (Android shows the real install button; iPhone shows how to add it to the Home Screen). */
export function InstallApp() {
  const [evt, setEvt] = React.useState<Prompt | null>(null);
  const [ios, setIos] = React.useState(false);
  const [hidden, setHidden] = React.useState(true);
  React.useEffect(() => {
    if (navigator.userAgent.includes("LuxuryStoreApp")) return;      // inside the Android app: nothing to install
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone;
    let dismissed = false;
    try { dismissed = localStorage.getItem("ls_install_dismissed") === "1"; } catch { /* ignore */ }
    if (standalone || dismissed) return;
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent);
    setIos(isIos);
    if (isIos && window.innerWidth < 768) setHidden(false);
    const f = (e: Event) => { e.preventDefault(); setEvt(e as Prompt); setHidden(false); };
    window.addEventListener("beforeinstallprompt", f);
    return () => window.removeEventListener("beforeinstallprompt", f);
  }, []);
  if (hidden || (!evt && !ios)) return null;
  const close = () => { setHidden(true); try { localStorage.setItem("ls_install_dismissed", "1"); } catch { /* ignore */ } };
  return (
    <div role="dialog" aria-label="Install the app" className="pop fixed inset-x-3 bottom-20 z-40 flex items-center gap-3 rounded-2xl border border-on-dark/15 bg-dark p-3 text-on-dark shadow-2xl md:bottom-5 md:left-auto md:right-5 md:w-96">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-on-primary"><Download className="h-5 w-5" /></span>
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-semibold">Get the app</p>
        <p className="text-xs text-on-dark/70">{ios ? <>Tap <Share className="inline h-3.5 w-3.5" /> then “Add to Home Screen”.</> : "Install for faster shopping and order updates."}</p>
      </div>
      {evt && <button onClick={async () => { await evt.prompt(); await evt.userChoice; setEvt(null); close(); }} className="h-9 rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary">Install</button>}
      <button onClick={close} aria-label="Dismiss" className="rounded-md p-1 text-on-dark/60 hover:text-on-dark"><X className="h-4 w-4" /></button>
    </div>
  );
}
