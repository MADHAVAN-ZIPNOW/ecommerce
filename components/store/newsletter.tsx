"use client";
import * as React from "react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/client";

export function NewsletterForm() {
  const [email, setEmail] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try { await api.post("/api/store/newsletter", { email }); toast.success("You are subscribed. Thank you!"); setEmail(""); }
    catch (err) { toast.error(err instanceof ApiError ? err.message : "Could not subscribe."); }
    finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="flex gap-2" noValidate>
      <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter your email address" aria-label="Email address"
        className="h-11 min-w-0 flex-1 rounded-lg border border-on-dark/20 bg-on-dark/5 px-4 text-sm text-on-dark placeholder:text-on-dark/50 focus:border-primary focus:outline-none" />
      <button disabled={busy || !email} className="h-11 shrink-0 rounded-lg bg-primary px-6 text-sm font-semibold text-on-primary transition-all hover:brightness-95 disabled:opacity-60">{busy ? "…" : "Subscribe"}</button>
    </form>
  );
}
