import type { Metadata } from "next";
import { Mail, MapPin, Phone } from "lucide-react";
import { getSettings } from "@/lib/settings";
import { ContactForm } from "@/features/catalog/contact-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Contact us", description: "Get in touch with the store." };

export default async function ContactPage() {
  const s = await getSettings();
  const rows = [
    { icon: Phone, label: "Phone", value: s["store.phone"], href: s["store.phone"] ? `tel:${s["store.phone"]!.replace(/[^\d+]/g, "")}` : "" },
    { icon: Mail, label: "Email", value: s["store.email"], href: s["store.email"] ? `mailto:${s["store.email"]}` : "" },
    { icon: MapPin, label: "Address", value: s["store.address"], href: "" },
  ].filter((r) => r.value?.trim());
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Contact us</h1>
      <p className="mt-1 text-sm text-muted">Questions about an order or a product? Send us a message.</p>
      <div className="mt-8 grid gap-8 md:grid-cols-[1fr_1.3fr]">
        <div className="space-y-4">
          {rows.length === 0 ? <p className="rounded-2xl bg-soft p-5 text-sm text-muted">Contact details have not been added yet.</p> : rows.map((r) => (
            <div key={r.label} className="flex items-start gap-4 rounded-2xl border border-line p-5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-dark text-primary"><r.icon className="h-5 w-5" aria-hidden /></span>
              <div className="min-w-0"><p className="text-xs font-medium uppercase tracking-wider text-muted">{r.label}</p>{r.href ? <a href={r.href} className="break-words font-semibold hover:text-brand-strong">{r.value}</a> : <p className="whitespace-pre-line font-semibold">{r.value}</p>}</div>
            </div>
          ))}
        </div>
        <ContactForm />
      </div>
    </div>
  );
}
