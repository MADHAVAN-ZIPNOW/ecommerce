import type { Metadata } from "next";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { listCategories } from "@/server/catalog";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Categories", description: "Browse every product category." };

export default async function CategoriesPage() {
  const cats = await listCategories();
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Shop by Category</h1>
      <p className="mt-1 text-sm text-muted">Find what you are looking for.</p>
      {cats.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-line bg-soft px-6 py-16 text-center">
          <h2 className="text-lg font-semibold">No categories yet</h2>
          <p className="mt-1 text-sm text-muted">Categories will appear here once products are added.</p>
          <Link href="/shop" className="mt-5 inline-flex h-11 items-center rounded-lg bg-primary px-6 text-sm font-semibold text-on-primary">Go to shop</Link>
        </div>
      ) : (
        <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {cats.map((c) => (
            <li key={c.id}>
              <Link href={`/shop?category=${encodeURIComponent(c.slug)}`} className="group block overflow-hidden rounded-2xl border border-line bg-bg transition-all hover:-translate-y-0.5 hover:shadow-card">
                <span className="flex aspect-[4/3] items-center justify-center overflow-hidden bg-dark text-primary">
                  {c.imageId ? <img src={`/api/images/${c.imageId}`} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" /> : <Sparkles className="h-10 w-10" aria-hidden />}
                </span>
                <span className="block p-3.5"><span className="block font-semibold">{c.name}</span><span className="text-xs text-muted">{c.count} {c.count === 1 ? "product" : "products"}</span></span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
