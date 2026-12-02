import type { Metadata } from "next";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { razorpayEnabled } from "@/server/payments";
import { CheckoutView } from "@/features/checkout/checkout-view";

export const metadata: Metadata = { title: "Checkout" };
export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const [s, session] = await Promise.all([getSettings(), getSession()]);
  const u = session ? await db.user.findUnique({ where: { id: session.uid }, select: { name: true, email: true, phone: true } }) : null;
  return <CheckoutView codEnabled={s["cod.enabled"] === "on"} onlineEnabled={razorpayEnabled()} user={u} />;
}
