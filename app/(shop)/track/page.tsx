import type { Metadata } from "next";
import Link from "next/link";
import { TrackForm } from "@/features/checkout/track-form";

export const metadata: Metadata = { title: "Track your order" };

export default function TrackPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:py-16">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Track your order</h1>
      <p className="mb-6 mt-2 text-sm text-muted">Enter the order number from your confirmation email and the email you used. Have an account? <Link href="/login?next=/account/orders" className="font-medium text-brand-strong underline">Sign in</Link> to see all your orders.</p>
      <TrackForm />
    </div>
  );
}
