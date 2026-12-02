import Link from "next/link";
import { Crown, Mail, MapPin, Phone } from "lucide-react";
import { NewsletterForm } from "@/components/store/newsletter";

export function Footer({ s }: { s: Record<string, string> }) {
  const social = [{ k: "social.instagram", abbr: "IG", label: "Instagram" }, { k: "social.facebook", abbr: "FB", label: "Facebook" }, { k: "social.x", abbr: "X", label: "X" }, { k: "social.youtube", abbr: "YT", label: "YouTube" }].filter((x) => s[x.k]);
  return (
    <footer className="mt-16 bg-dark text-on-dark">
      <div className="border-b border-on-dark/10">
        <div className="mx-auto grid max-w-7xl items-center gap-5 px-4 py-8 sm:px-6 md:grid-cols-2">
          <div><h2 className="text-lg font-semibold">Join Our Newsletter</h2><p className="mt-1 text-sm text-on-dark/70">Get the latest news, new arrivals and exclusive offers in your inbox.</p></div>
          <NewsletterForm />
        </div>
      </div>
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-4">
        <div>
          <p className="flex items-center gap-2 text-lg font-semibold"><Crown className="h-5 w-5 text-primary" aria-hidden />{s["store.name"]}</p>
          <p className="mt-3 text-sm text-on-dark/70">{s["store.tagline"]}</p>
          {social.length > 0 && <div className="mt-4 flex gap-2">{social.map((x) => <a key={x.k} href={s[x.k]} target="_blank" rel="noopener noreferrer" aria-label={x.label} className="flex h-9 w-9 items-center justify-center rounded-full border border-on-dark/20 hover:border-primary hover:text-primary"><span className="text-[11px] font-bold">{x.abbr}</span></a>)}</div>}
        </div>
        <div>
          <h3 className="text-sm font-semibold">Contact</h3>
          <ul className="mt-3 space-y-2 text-sm text-on-dark/70">
            {s["store.phone"] && <li className="flex gap-2"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{s["store.phone"]}</li>}
            {s["store.email"] && <li className="flex gap-2"><Mail className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{s["store.email"]}</li>}
            {s["store.address"] && <li className="flex gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{s["store.address"]}</li>}
            {!s["store.phone"] && !s["store.email"] && !s["store.address"] && <li>Contact details are added by the store admin.</li>}
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold">Quick Links</h3>
          <ul className="mt-3 space-y-2 text-sm text-on-dark/70">
            {[["/shop", "Shop"], ["/categories", "Categories"], ["/offers", "Offers"], ["/about", "About Us"], ["/contact", "Contact"], ["/track", "Track my order"], ["/app", "Get the Android app"]].map(([h, l]) => <li key={h}><Link href={h!} className="inline-block py-1.5 hover:text-primary">{l}</Link></li>)}
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold">We Accept</h3>
          <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
            <span className="rounded-md bg-on-dark px-2.5 py-1 text-dark">UPI</span><span className="rounded-md bg-on-dark px-2.5 py-1 text-dark">VISA</span><span className="rounded-md bg-on-dark px-2.5 py-1 text-dark">Mastercard</span><span className="rounded-md bg-on-dark px-2.5 py-1 text-dark">RuPay</span>
            {s["cod.enabled"] === "on" && <span className="rounded-md border border-on-dark/30 px-2.5 py-1">Cash on Delivery</span>}
          </div>
        </div>
      </div>
      <div className="border-t border-on-dark/10 py-4 text-center text-xs text-on-dark/60">© {new Date().getFullYear()} {s["store.name"]}. All rights reserved.</div>
    </footer>
  );
}
