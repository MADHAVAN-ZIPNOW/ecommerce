"use client";
import * as React from "react";
import { useMutation } from "@tanstack/react-query";
import { CheckCircle2 } from "lucide-react";
import { Button, Field, Input, Textarea } from "@/components/ui";
import { api, ApiError } from "@/lib/client";

export function ContactForm() {
  const [v, setV] = React.useState({ name: "", email: "", message: "" });
  const [fields, setFields] = React.useState<Record<string, string>>({});
  const [error, setError] = React.useState("");
  const m = useMutation({
    mutationFn: () => api.post("/api/store/contact", v),
    onSuccess: () => { setFields({}); setError(""); },
    onError: (e) => { if (e instanceof ApiError) { setFields(e.fields ?? {}); setError(e.fields ? "" : e.message); } else setError("Something went wrong. Please try again."); },
  });
  if (m.isSuccess) {
    return <div role="status" className="flex flex-col items-center rounded-2xl border border-line p-8 text-center"><CheckCircle2 className="h-10 w-10 text-ok" aria-hidden /><h2 className="mt-3 text-lg font-semibold">Message sent</h2><p className="mt-1 text-sm text-muted">Thank you. We will get back to you by e-mail.</p></div>;
  }
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV((o) => ({ ...o, [k]: e.target.value }));
  return (
    <form onSubmit={(e) => { e.preventDefault(); m.mutate(); }} className="space-y-4 rounded-2xl border border-line p-5 sm:p-6" noValidate>
      <Field label="Your name" required error={fields.name}><Input value={v.name} onChange={set("name")} autoComplete="name" maxLength={100} /></Field>
      <Field label="Email" required error={fields.email}><Input type="email" value={v.email} onChange={set("email")} autoComplete="email" maxLength={200} /></Field>
      <Field label="Message" required error={fields.message}><Textarea rows={5} value={v.message} onChange={set("message")} maxLength={3000} /></Field>
      {error && <p role="alert" className="rounded-lg bg-bad/10 p-3 text-sm text-bad">{error}</p>}
      <Button type="submit" size="lg" loading={m.isPending} className="w-full">Send message</Button>
    </form>
  );
}
