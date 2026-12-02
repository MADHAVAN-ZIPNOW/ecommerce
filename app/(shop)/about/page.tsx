import type { Metadata } from "next";
import Link from "next/link";
import { PackageCheck, RotateCcw, ShieldCheck, Headphones } from "lucide-react";
import { getSettings } from "@/lib/settings";
import { rupees } from "@/lib/utils";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return { title: `About ${s["store.name"]}`, description: s["store.tagline"] };
}

export default async function AboutPage() {
  const s = await getSettings();
  const freeAbove = parseInt(s["shipping.freeAbove"] ?? "0", 10) || 0;
  const days = parseInt(s["returns.days"] ?? "0", 10) || 0;
  const points = [
    { icon: ShieldCheck, title: "Secure shopping", text: "Your account and orders are protected." },
    { icon: PackageCheck, title: "Delivery", text: freeAbove > 0 ? `Free delivery on orders above ${rupees(freeAbove)}.` : "Free delivery on every order." },
    ...(days > 0 ? [{ icon: RotateCcw, title: "Returns", text: `Easy returns within ${days} ${days === 1 ? "day" : "days"} of delivery.` }] : []),
    { icon: Headphones, title: "Support", text: "Questions about an order? Get in touch and we will help." },
  ];
  return (
    <>
      <section className="bg-dark text-on-dark"><div className="mx-auto max-w-4xl px-4 py-14 text-center sm:px-6 sm:py-20">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">About us</p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-5xl">{s["store.name"]}</h1>
        {s["store.tagline"] && <p className="mx-auto mt-4 max-w-xl text-on-dark/75">{s["store.tagline"]}</p>}
      </div></section>
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
        <p className="text-lg leading-relaxed">Welcome to {s["store.name"]}. We bring you a carefully chosen range of products, with clear prices, honest descriptions and a simple way to order, whether you shop on your phone or your computer.</p>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2">
          {points.map((p) => (
            <li key={p.title} className="flex items-start gap-4 rounded-2xl border border-line p-5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-dark text-primary"><p.icon className="h-5 w-5" aria-hidden /></span>
              <span><b className="block">{p.title}</b><span className="text-sm text-muted">{p.text}</span></span>
            </li>
          ))}
        </ul>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/shop" className="inline-flex h-11 items-center rounded-lg bg-primary px-6 text-sm font-semibold text-on-primary">Start shopping</Link>
          <Link href="/contact" className="inline-flex h-11 items-center rounded-lg border border-line px-6 text-sm font-semibold hover:border-ink">Contact us</Link>
        </div>
      </div>
    </>
  );
}
