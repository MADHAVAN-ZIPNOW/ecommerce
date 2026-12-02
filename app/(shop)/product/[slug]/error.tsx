"use client";
import { ErrorState } from "@/components/ui";

export default function ProductError({ reset }: { error: Error; reset: () => void }) {
  return <div className="mx-auto max-w-3xl px-4 py-16"><ErrorState message="We could not load this product. Please try again." onRetry={reset} /></div>;
}
