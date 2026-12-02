"use client";
import * as React from "react";
import { CheckCircle2, CircleAlert } from "lucide-react";
import { api } from "@/lib/client";
import { Badge, Button, Card, CardHeader, ErrorState, Field, Input, PageHeader, Skeleton, Textarea } from "@/components/ui";
import { fromPaise, toPaise } from "@/lib/utils";
import { fieldErrors, Switch, useAction, useAdmin } from "./kit";

type D = {
  values: { email: string; phone: string; address: string; instagram: string; facebook: string; x: string; youtube: string; freeAbove: number; fee: number; cod: boolean; returnDays: number; categoriesTitle: string; bestSellersTitle: string };
  payments: { razorpay: boolean }; mail: { mode: "graph" | "smtp" | "log"; override: boolean };
};
type F = Record<string, string> & { cod: never };

export function SettingsPage() {
  const { data, loading, error, retry } = useAdmin<D>("/api/admin/settings");
  const [f, setF] = React.useState<Record<string, string> | null>(null);
  const [cod, setCod] = React.useState(true);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const { run, busy } = useAction();
  React.useEffect(() => {
    if (data && !f) { const v = data.values; setCod(v.cod); setF({ email: v.email, phone: v.phone, address: v.address, instagram: v.instagram, facebook: v.facebook, x: v.x, youtube: v.youtube, freeAbove: fromPaise(v.freeAbove), fee: fromPaise(v.fee), returnDays: String(v.returnDays), categoriesTitle: v.categoriesTitle, bestSellersTitle: v.bestSellersTitle }); }
  }, [data, f]);
  if (error) return <><PageHeader title="Settings" /><Card><ErrorState message={error} onRetry={retry} /></Card></>;
  if (loading || !data || !f) return <><PageHeader title="Settings" /><Skeleton className="h-96" /></>;
  const set = (k: string, v: string) => setF((p) => ({ ...p!, [k]: v }));
  const save = async () => {
    const e: Record<string, string> = {};
    const money = (k: string) => { if (!/^\d+(\.\d{1,2})?$/.test(f[k]!.trim())) e[k] = "Enter an amount like 999 or 79.50."; };
    money("freeAbove"); money("fee");
    if (!/^\d+$/.test(f.returnDays!.trim())) e.returnDays = "Whole number of days.";
    for (const k of ["instagram", "facebook", "x", "youtube"]) if (f[k]!.trim() && !/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(f[k]!.trim())) e[k] = "Enter a full link starting with https://";
    if (f.email!.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email!.trim())) e.email = "Enter a valid email.";
    setErrors(e);
    if (Object.keys(e).length) return;
    await run(async () => { try { return await api.put("/api/admin/settings", { ...f, freeAbove: toPaise(f.freeAbove!), fee: toPaise(f.fee!), returnDays: Number(f.returnDays), cod }); } catch (x) { setErrors(fieldErrors(x)); throw x; } }, "Settings saved.");
  };
  const text = (k: string, label: string, extra?: { hint?: string; type?: string }) => <Field label={label} error={errors[k]} hint={extra?.hint}><Input type={extra?.type} value={f[k]} onChange={(e) => set(k, e.target.value)} /></Field>;
  const mailText = { graph: "Sending through Microsoft 365", smtp: "Sending through SMTP", log: "Not set up: e-mails are only written to the server log" }[data.mail.mode];
  return (
    <>
      <PageHeader title="Settings" subtitle="Contact details, delivery, payments and home page titles." actions={<Button loading={busy} onClick={save}>Save settings</Button>} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card><CardHeader title="Contact" /><div className="space-y-4 p-5">{text("email", "Store e-mail", { hint: "Also receives new-order notifications.", type: "email" })}{text("phone", "Phone")}<Field label="Address"><Textarea rows={3} value={f.address} onChange={(e) => set("address", e.target.value)} /></Field></div></Card>
        <Card><CardHeader title="Social links" /><div className="space-y-4 p-5">{text("instagram", "Instagram")}{text("facebook", "Facebook")}{text("x", "X (Twitter)")}{text("youtube", "YouTube")}</div></Card>
        <Card><CardHeader title="Shipping and payment" /><div className="space-y-4 p-5">
          {text("freeAbove", "Free delivery above (₹)", { hint: "Orders at or above this amount ship free. Use 0 for always free." })}{text("fee", "Delivery fee (₹)")}
          <Switch checked={cod} onChange={setCod} label="Cash on Delivery available" />{text("returnDays", "Return window (days)")}</div></Card>
        <Card><CardHeader title="Home page" /><div className="space-y-4 p-5">{text("categoriesTitle", "Categories section title")}{text("bestSellersTitle", "Best sellers section title")}</div></Card>
        <Card><CardHeader title="Online payments" /><div className="space-y-2 p-5 text-sm">
          <p className="flex items-center gap-2">{data.payments.razorpay ? <><CheckCircle2 className="h-5 w-5 text-ok" aria-hidden /><Badge tone="green">Razorpay is configured</Badge></> : <><CircleAlert className="h-5 w-5 text-warn" aria-hidden /><Badge tone="amber">Razorpay is not configured</Badge></>}</p>
          <p className="text-muted">{data.payments.razorpay ? "Shoppers can pay online by card, UPI and net banking." : "Only Cash on Delivery works for now. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to the server environment to turn on online payments."}</p></div></Card>
        <Card><CardHeader title="E-mail" /><div className="space-y-2 p-5 text-sm">
          <p className="flex items-center gap-2">{data.mail.mode === "log" ? <CircleAlert className="h-5 w-5 text-warn" aria-hidden /> : <CheckCircle2 className="h-5 w-5 text-ok" aria-hidden />}<Badge tone={data.mail.mode === "log" ? "amber" : "green"}>{mailText}</Badge></p>
          {data.mail.override && <p className="text-muted">All e-mails are redirected to one test inbox.</p>}</div></Card>
      </div>
    </>
  );
}
