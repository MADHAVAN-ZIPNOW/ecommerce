import type { Metadata } from "next";
import { getSession } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { getAccessibleOrder, toView } from "@/server/orders";
import { OrderPageView } from "@/features/checkout/order-view";
import { TrackForm } from "@/features/checkout/track-form";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function OrderPage({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const [user, s] = await Promise.all([getSession(), getSettings()]);
  const o = await getAccessibleOrder(number, user);
  if (!o) {
    // Same screen for "no such order" and "not yours": nothing is revealed until the e-mail matches.
    return (
      <div className="mx-auto max-w-md px-4 py-10 sm:py-16">
        <h1 className="text-2xl font-bold tracking-tight">View your order</h1>
        <p className="mb-6 mt-2 text-sm text-muted">To protect your privacy, confirm the email used for order {number.slice(0, 30)}.</p>
        <TrackForm initialNumber={number.slice(0, 30).toUpperCase()} redirect={false} />
      </div>
    );
  }
  const fresh = Date.now() - o.createdAt.getTime() < 10 * 60_000;
  return <OrderPageView initial={toView(o)} contact={{ name: s["store.name"] ?? "", email: s["store.email"] ?? "", phone: s["store.phone"] ?? "" }} fresh={fresh} />;
}
