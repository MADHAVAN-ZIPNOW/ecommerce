"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { Button, Field, Input } from "@/components/ui";
import { api, ApiError } from "@/lib/client";

/** Guests prove they own an order with its number and e-mail. Also used on /order/<number> when this browser has no access yet. */
export function TrackForm({ initialNumber = "", initialEmail = "", redirect = true }: { initialNumber?: string; initialEmail?: string; redirect?: boolean }) {
  const router = useRouter();
  const [number, setNumber] = React.useState(initialNumber);
  const [email, setEmail] = React.useState(initialEmail);
  const [errs, setErrs] = React.useState<Record<string, string>>({});
  const [msg, setMsg] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const f: Record<string, string> = {};
    if (number.trim().length < 5) f.number = "Enter your order number, like LS-20261202-1042.";
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) f.email = "Enter the email used for the order.";
    setErrs(f); setMsg("");
    if (Object.keys(f).length) return;
    setBusy(true);
    try {
      const r = await api.post<{ number: string }>("/api/store/orders/track", { number, email });
      if (redirect) router.push(`/order/${r.number}`); else router.refresh();
    } catch (err) { setMsg(err instanceof ApiError ? err.message : "Something went wrong. Please try again."); setBusy(false); }
  }
  return (
    <form onSubmit={submit} noValidate className="space-y-4 rounded-2xl border border-line bg-surface p-5 shadow-card">
      <Field label="Order number" required error={errs.number}><Input value={number} onChange={(e) => setNumber(e.target.value.toUpperCase())} placeholder="LS-20261202-1042" autoComplete="off" /></Field>
      <Field label="Email used for the order" required error={errs.email}><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
      {msg && <p role="alert" className="text-sm text-bad">{msg}</p>}
      <Button type="submit" size="lg" loading={busy} className="w-full bg-primary text-on-primary">Track order</Button>
    </form>
  );
}
