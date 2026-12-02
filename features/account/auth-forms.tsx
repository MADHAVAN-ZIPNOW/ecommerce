"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { Button, Field, Input } from "@/components/ui";
import { api, ApiError } from "@/lib/client";
import { PHONE_RE } from "@/features/checkout/schema";

/** Only same-site relative paths are allowed as a redirect target (no //host, no backslashes, no schemes). */
export function safeNext(n?: string | null): string | null {
  if (!n || !n.startsWith("/") || n.startsWith("//") || n.includes("\\") || /[\u0000-\u001f]/.test(n)) return null;
  return n;
}
const EMAIL = /^\S+@\S+\.\S+$/;
const pwProblem = (v: string) => (v.length < 8 ? "Use at least 8 characters." : !/[A-Za-z]/.test(v) ? "Add a letter." : !/[0-9]/.test(v) ? "Add a number." : "");

function Shell({ title, sub, children, foot }: { title: string; sub?: string; children: React.ReactNode; foot?: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:py-16">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
      {sub && <p className="mt-2 text-sm text-muted">{sub}</p>}
      <div className="mt-6 rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6">{children}</div>
      {foot && <p className="mt-5 text-center text-sm text-muted">{foot}</p>}
    </div>
  );
}
const cta = "h-12 w-full bg-primary text-on-primary";
const lk = "font-medium text-brand-strong underline";

export function LoginForm({ next }: { next?: string }) {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [pw, setPw] = React.useState("");
  const [errs, setErrs] = React.useState<Record<string, string>>({});
  const [msg, setMsg] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const target = safeNext(next);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const f: Record<string, string> = {};
    if (!EMAIL.test(email.trim())) f.email = "Enter a valid email.";
    if (!pw) f.password = "Enter your password.";
    setErrs(f); setMsg("");
    if (Object.keys(f).length) return;
    setBusy(true);
    try {
      const r = await api.post<{ role: string }>("/api/auth/login", { email, password: pw });
      router.replace(r.role === "ADMIN" ? "/admin" : target ?? "/account");
      router.refresh();
    } catch (err) { setMsg(err instanceof ApiError ? err.message : "Something went wrong."); setBusy(false); }
  }
  const q = target ? `?next=${encodeURIComponent(target)}` : "";
  return (
    <Shell title="Welcome back" sub="Sign in to see your orders and saved addresses." foot={<>New here? <Link href={`/register${q}`} className={lk}>Create an account</Link></>}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Email" required error={errs.email}><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
        <Field label="Password" required error={errs.password}><Input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" /></Field>
        {msg && <p role="alert" className="text-sm text-bad">{msg}</p>}
        <Button type="submit" size="lg" loading={busy} className={cta}>Sign in</Button>
        <p className="text-center text-sm"><Link href="/forgot-password" className={lk}>Forgot your password?</Link></p>
      </form>
    </Shell>
  );
}

export function RegisterForm({ next }: { next?: string }) {
  const router = useRouter();
  const [v, setV] = React.useState({ name: "", email: "", phone: "", password: "" });
  const [errs, setErrs] = React.useState<Record<string, string>>({});
  const [msg, setMsg] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const target = safeNext(next);
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value });
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const f: Record<string, string> = {};
    if (v.name.trim().length < 2) f.name = "Enter your name.";
    if (!EMAIL.test(v.email.trim())) f.email = "Enter a valid email.";
    if (v.phone.trim() && !PHONE_RE.test(v.phone.trim())) f.phone = "Enter a valid 10-digit mobile number.";
    const pp = pwProblem(v.password); if (pp) f.password = pp;
    setErrs(f); setMsg("");
    if (Object.keys(f).length) return;
    setBusy(true);
    try {
      await api.post("/api/auth/register", v);
      router.replace(target ?? "/account");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) { setErrs(err.fields ?? {}); setMsg(err.message); } else setMsg("Something went wrong.");
      setBusy(false);
    }
  }
  const q = target ? `?next=${encodeURIComponent(target)}` : "";
  return (
    <Shell title="Create your account" sub="Track orders and check out faster." foot={<>Already have an account? <Link href={`/login${q}`} className={lk}>Sign in</Link></>}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Full name" required error={errs.name}><Input value={v.name} onChange={set("name")} autoComplete="name" /></Field>
        <Field label="Email" required error={errs.email}><Input type="email" value={v.email} onChange={set("email")} autoComplete="email" /></Field>
        <Field label="Mobile number (optional)" error={errs.phone}><Input value={v.phone} onChange={set("phone")} inputMode="tel" autoComplete="tel" /></Field>
        <Field label="Password" required error={errs.password} hint="At least 8 characters, with a letter and a number."><Input type="password" value={v.password} onChange={set("password")} autoComplete="new-password" /></Field>
        {msg && <p role="alert" className="text-sm text-bad">{msg}</p>}
        <Button type="submit" size="lg" loading={busy} className={cta}>Create account</Button>
      </form>
    </Shell>
  );
}

export function ForgotForm() {
  const [email, setEmail] = React.useState("");
  const [err, setErr] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [sent, setSent] = React.useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!EMAIL.test(email.trim())) return setErr("Enter a valid email.");
    setErr(""); setBusy(true);
    try { await api.post("/api/auth/forgot", { email }); setSent(true); }
    catch (x) { setErr(x instanceof ApiError ? x.message : "Something went wrong."); }
    finally { setBusy(false); }
  }
  return (
    <Shell title="Forgot your password?" sub="Enter your email and we will send you a link to choose a new one." foot={<Link href="/login" className={lk}>Back to sign in</Link>}>
      {sent ? (
        <div role="status" className="flex gap-3 text-sm"><CheckCircle2 className="h-5 w-5 shrink-0 text-ok" aria-hidden /><p>If an account exists for <b>{email}</b>, a reset link is on its way. It works for 30 minutes.</p></div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          <Field label="Email" required error={err}><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
          <Button type="submit" size="lg" loading={busy} className={cta}>Send reset link</Button>
        </form>
      )}
    </Shell>
  );
}

export function ResetForm({ token }: { token: string }) {
  const router = useRouter();
  const [pw, setPw] = React.useState("");
  const [pw2, setPw2] = React.useState("");
  const [errs, setErrs] = React.useState<Record<string, string>>({});
  const [msg, setMsg] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [done, setDone] = React.useState(false);
  if (!token) return <Shell title="Reset link missing" foot={<Link href="/forgot-password" className={lk}>Ask for a new link</Link>}><p className="text-sm text-muted">This page needs the link from your email.</p></Shell>;
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const f: Record<string, string> = {};
    const pp = pwProblem(pw); if (pp) f.password = pp;
    if (pw2 !== pw) f.confirm = "The passwords do not match.";
    setErrs(f); setMsg("");
    if (Object.keys(f).length) return;
    setBusy(true);
    try { await api.post("/api/auth/forgot", { token, password: pw }); setDone(true); setTimeout(() => router.push("/login"), 1800); }
    catch (x) { setMsg(x instanceof ApiError ? x.message : "Something went wrong."); setBusy(false); }
  }
  return (
    <Shell title="Choose a new password" foot={<Link href="/forgot-password" className={lk}>Need a new link?</Link>}>
      {done ? <div role="status" className="flex gap-3 text-sm"><CheckCircle2 className="h-5 w-5 shrink-0 text-ok" aria-hidden /><p>Your password was changed. Taking you to sign in...</p></div> : (
        <form onSubmit={submit} noValidate className="space-y-4">
          <Field label="New password" required error={errs.password} hint="At least 8 characters, with a letter and a number."><Input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" /></Field>
          <Field label="Confirm new password" required error={errs.confirm}><Input type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" /></Field>
          {msg && <p role="alert" className="text-sm text-bad">{msg} <Link href="/forgot-password" className={lk}>Get a new link</Link></p>}
          <Button type="submit" size="lg" loading={busy} className={cta}>Change password</Button>
        </form>
      )}
    </Shell>
  );
}
