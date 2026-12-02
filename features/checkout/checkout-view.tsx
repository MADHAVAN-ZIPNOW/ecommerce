"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Banknote, CreditCard, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { Button, EmptyState, ErrorState, Field, Input, Skeleton, Textarea } from "@/components/ui";
import { useShop } from "@/components/providers";
import { api, ApiError } from "@/lib/client";
import { cn, rupees } from "@/lib/utils";
import { AddressForm, emptyAddress, type AddressErrors } from "./address-form";
import { checkoutSchema, type AddressInput } from "./schema";
import { useCartPricing } from "./use-cart";
import { Totals } from "./summary";

type Saved = AddressInput & { id: string; isDefault: boolean };
type Rzp = { keyId: string; razorpayOrderId: string; amount: number; currency: string; name: string; email: string; phone: string };
declare global { interface Window { Razorpay?: new (o: Record<string, unknown>) => { open(): void; on(e: string, f: (r: unknown) => void): void } } }

function loadRazorpay(): Promise<boolean> {
  return new Promise((res) => {
    if (window.Razorpay) return res(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => res(true);
    s.onerror = () => res(false);
    document.body.appendChild(s);
  });
}

export function CheckoutView({ codEnabled, onlineEnabled, user }: { codEnabled: boolean; onlineEnabled: boolean; user: { name: string; email: string; phone: string } | null }) {
  const router = useRouter();
  const { clearCart } = useShop();
  const { cart, ready, coupon, setCoupon, priced, loading, error, refetch } = useCartPricing();
  const [email, setEmail] = React.useState(user?.email ?? "");
  const [phone, setPhone] = React.useState(user?.phone ?? "");
  const [addr, setAddr] = React.useState<AddressInput>({ ...emptyAddress, name: user?.name ?? "", phone: user?.phone ?? "" });
  const [savedId, setSavedId] = React.useState<string>("new");
  const [save, setSave] = React.useState(true);
  const [method, setMethod] = React.useState<"COD" | "ONLINE">(codEnabled ? "COD" : "ONLINE");
  const [note, setNote] = React.useState("");
  const [errs, setErrs] = React.useState<Record<string, string>>({});
  const [formErr, setFormErr] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const saved = useQuery({ queryKey: ["addresses"], enabled: !!user, queryFn: () => api.get<{ addresses: Saved[] }>("/api/account/addresses") });
  const pickedDefault = React.useRef(false);
  React.useEffect(() => {
    const list = saved.data?.addresses;
    if (!list || pickedDefault.current) return;
    pickedDefault.current = true;
    const d = list.find((a) => a.isDefault) ?? list[0];
    if (d) { setSavedId(d.id); setAddr({ name: d.name, phone: d.phone, line1: d.line1, line2: d.line2, city: d.city, state: d.state, pincode: d.pincode }); if (!phone) setPhone(d.phone); }
  }, [saved.data, phone]);

  function choose(id: string) {
    setSavedId(id);
    const a = saved.data?.addresses.find((x) => x.id === id);
    setAddr(a ? { name: a.name, phone: a.phone, line1: a.line1, line2: a.line2, city: a.city, state: a.state, pincode: a.pincode } : { ...emptyAddress, name: user?.name ?? "" });
  }

  if (!ready || (cart.length > 0 && loading && !priced)) return <div className="mx-auto max-w-5xl space-y-3 px-4 py-8 sm:px-6"><Skeleton className="h-8 w-40" /><Skeleton className="h-64 rounded-2xl" /></div>;
  if (cart.length === 0) return <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6"><EmptyState icon={<ShoppingBag className="h-6 w-6" />} title="Your cart is empty" text="Add items before checking out." action={<Link href="/shop" className="inline-flex h-10 items-center rounded-lg bg-primary px-5 text-sm font-semibold text-on-primary">Continue shopping</Link>} /></div>;
  if (error && !priced) return <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6"><ErrorState message="We could not load your order." onRetry={() => refetch()} /></div>;
  const p = priced!;

  async function place(e: React.FormEvent) {
    e.preventDefault();
    setFormErr("");
    const parsed = checkoutSchema.safeParse({ lines: cart.map((l) => ({ id: l.id, qty: l.qty })), coupon: p.coupon?.code ?? "", email, phone, address: addr, saveAddress: !!user && save && savedId === "new", paymentMethod: method, note });
    if (!parsed.success) {
      const f: Record<string, string> = {};
      for (const i of parsed.error.issues) f[i.path.join(".")] ??= i.message;
      setErrs(f);
      setFormErr(f.lines ?? "Please check the highlighted fields.");
      document.getElementById("checkout-form")?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
      return;
    }
    setErrs({});
    setBusy(true);
    try {
      const r = await api.post<{ number: string; paymentMethod: "COD" | "ONLINE" }>("/api/store/checkout", parsed.data);
      if (r.paymentMethod === "COD") { clearCart(); setCoupon(""); router.push(`/order/${r.number}`); return; }
      await payOnline(r.number);
    } catch (err) {
      if (err instanceof ApiError) {
        const f: Record<string, string> = {};
        for (const [k, v] of Object.entries(err.fields ?? {})) f[k] = v;
        setErrs(f);
        setFormErr(err.message);
        if (err.status === 409) void refetch();
      } else setFormErr("Something went wrong. Please try again.");
      setBusy(false);
    }
  }

  async function payOnline(number: string) {
    try {
      const cfg = await api.post<Rzp>("/api/store/payments/create", { number });
      if (!(await loadRazorpay()) || !window.Razorpay) throw new Error("script");
      let finished = false;
      const rz = new window.Razorpay({
        key: cfg.keyId, order_id: cfg.razorpayOrderId, amount: cfg.amount, currency: cfg.currency, name: cfg.name, description: `Order ${number}`,
        prefill: { email: cfg.email, contact: cfg.phone },
        handler: async (resp: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          finished = true;
          try {
            await api.post("/api/store/payments/verify", { number, ...resp });
            clearCart(); setCoupon("");
            router.push(`/order/${number}`);
          } catch (err) { setFormErr(err instanceof ApiError ? err.message : "We could not confirm your payment."); setBusy(false); }
        },
        modal: { ondismiss: async () => { if (finished) return; finished = true; await api.post("/api/store/payments/fail", { number, reason: "was cancelled" }).catch(() => undefined); setFormErr("Payment was cancelled. Your cart is safe; you can try again."); setBusy(false); } },
      });
      rz.on("payment.failed", async () => { if (finished) return; finished = true; await api.post("/api/store/payments/fail", { number, reason: "failed" }).catch(() => undefined); setFormErr("The payment failed. You were not charged. Please try again."); toast.error("Payment failed"); setBusy(false); });
      rz.open();
    } catch (err) {
      await api.post("/api/store/payments/fail", { number, reason: "failed" }).catch(() => undefined);
      setFormErr(err instanceof ApiError ? err.message : "Could not open the payment window. Please try again or choose Cash on Delivery.");
      setBusy(false);
    }
  }

  const E = (k: string) => errs[k];
  const addrErrors: AddressErrors = Object.fromEntries(Object.entries(errs).filter(([k]) => k.startsWith("address.")).map(([k, v]) => [k.slice(8), v]));
  const noMethod = !codEnabled && !onlineEnabled;

  return (
    <form id="checkout-form" onSubmit={place} noValidate className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Checkout</h1>
      {!user && <p className="mt-2 text-sm text-muted">Checking out as a guest. <Link href="/login?next=/checkout" className="font-medium text-brand-strong underline">Sign in</Link> to use saved addresses.</p>}
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className="space-y-4 rounded-2xl border border-line bg-surface p-4 sm:p-5" aria-labelledby="h-contact">
            <h2 id="h-contact" className="text-lg font-semibold">Contact</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Email" required error={E("email")} hint="We send your order updates here."><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
              <Field label="Phone" required error={E("phone")}><Input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" /></Field>
            </div>
          </section>

          <section className="space-y-4 rounded-2xl border border-line bg-surface p-4 sm:p-5" aria-labelledby="h-ship">
            <h2 id="h-ship" className="text-lg font-semibold">Shipping address</h2>
            {user && (saved.data?.addresses.length ?? 0) > 0 && (
              <div className="grid gap-2" role="radiogroup" aria-label="Saved addresses">
                {saved.data!.addresses.map((a) => (
                  <label key={a.id} className={cn("flex cursor-pointer gap-3 rounded-xl border p-3 text-sm", savedId === a.id ? "border-primary bg-brand-soft" : "border-line")}>
                    <input type="radio" name="saved" className="mt-1 accent-[var(--primary)]" checked={savedId === a.id} onChange={() => choose(a.id)} />
                    <span><b>{a.name}</b>{a.isDefault && <span className="ml-2 rounded bg-soft px-1.5 py-0.5 text-[11px]">Default</span>}<br />{a.line1}{a.line2 ? `, ${a.line2}` : ""}, {a.city}, {a.state} {a.pincode}<br />{a.phone}</span>
                  </label>
                ))}
                <label className={cn("flex cursor-pointer gap-3 rounded-xl border p-3 text-sm font-medium", savedId === "new" ? "border-primary bg-brand-soft" : "border-line")}>
                  <input type="radio" name="saved" className="accent-[var(--primary)]" checked={savedId === "new"} onChange={() => choose("new")} />Use a new address
                </label>
              </div>
            )}
            {savedId === "new" ? (
              <>
                <AddressForm value={addr} onChange={setAddr} errors={addrErrors} />
                {user && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={save} onChange={(e) => setSave(e.target.checked)} className="h-4 w-4 accent-[var(--primary)]" />Save this address for next time</label>}
              </>
            ) : Object.keys(addrErrors).length > 0 && <p role="alert" className="text-sm text-bad">This saved address is incomplete. Choose &quot;Use a new address&quot; to fix it.</p>}
          </section>

          <section className="space-y-3 rounded-2xl border border-line bg-surface p-4 sm:p-5" aria-labelledby="h-pay">
            <h2 id="h-pay" className="text-lg font-semibold">Payment</h2>
            {noMethod && <p role="alert" className="text-sm text-bad">No payment method is available right now. Please contact us.</p>}
            <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Payment method">
              {codEnabled && (
                <label className={cn("flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm", method === "COD" ? "border-primary bg-brand-soft" : "border-line")}>
                  <input type="radio" name="pay" checked={method === "COD"} onChange={() => setMethod("COD")} className="accent-[var(--primary)]" />
                  <Banknote className="h-5 w-5 text-brand-strong" aria-hidden /><span><b>Cash on Delivery</b><br /><span className="text-muted">Pay when it arrives</span></span>
                </label>
              )}
              {onlineEnabled && (
                <label className={cn("flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm", method === "ONLINE" ? "border-primary bg-brand-soft" : "border-line")}>
                  <input type="radio" name="pay" checked={method === "ONLINE"} onChange={() => setMethod("ONLINE")} className="accent-[var(--primary)]" />
                  <CreditCard className="h-5 w-5 text-brand-strong" aria-hidden /><span><b>Pay online</b><br /><span className="text-muted">UPI, cards, net banking</span></span>
                </label>
              )}
            </div>
            <Field label="Order note (optional)" error={E("note")}><Textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} className="min-h-[72px]" placeholder="Anything we should know?" /></Field>
          </section>
        </div>

        <aside className="h-fit space-y-4 rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-5 lg:sticky lg:top-24" aria-label="Order summary">
          <h2 className="text-lg font-semibold">Order summary</h2>
          <ul className="space-y-3">
            {p.lines.map((l) => (
              <li key={l.id} className="flex gap-3 text-sm">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-soft">{l.image && <img src={`/api/images/${l.image}`} alt="" className="h-full w-full object-cover" />}</div>
                <div className="min-w-0 flex-1"><p className="line-clamp-2 font-medium">{l.name}</p><p className="text-muted">Qty {l.qty}</p>{l.error && <p role="alert" className="text-xs text-bad">{l.error}</p>}</div>
                <p className="font-medium">{l.error ? "" : rupees(l.lineTotal)}</p>
              </li>
            ))}
          </ul>
          <Totals p={{ ...p, couponCode: p.coupon?.code }} />
          {p.couponError && coupon && <p role="alert" className="text-xs text-bad">{p.couponError} <button type="button" className="underline" onClick={() => setCoupon("")}>Remove coupon</button></p>}
          {formErr && <p role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-bad">{formErr}</p>}
          <Button type="submit" size="lg" loading={busy} disabled={noMethod || !p.ok} className="h-12 w-full bg-primary text-on-primary">{method === "ONLINE" ? `Pay ${rupees(p.total)}` : "Place order"}</Button>
          <p className="text-center text-xs text-muted">By placing your order you agree to our terms. <Link href="/cart" className="underline">Edit cart</Link></p>
        </aside>
      </div>
    </form>
  );
}
