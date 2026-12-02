import Link from "next/link";

export default function ProductNotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">Product not found</h1>
      <p className="mt-2 text-sm text-muted">This product is no longer available or the link is wrong.</p>
      <Link href="/shop" className="mt-6 inline-flex h-11 items-center rounded-lg bg-primary px-6 text-sm font-semibold text-on-primary">Continue shopping</Link>
    </div>
  );
}
