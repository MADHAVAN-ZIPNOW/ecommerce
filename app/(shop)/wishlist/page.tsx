import type { Metadata } from "next";
import { WishlistView } from "@/features/catalog/wishlist-view";

export const metadata: Metadata = { title: "My Wishlist", robots: { index: false } };

export default function WishlistPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="mb-6 text-2xl font-bold tracking-tight sm:text-3xl">My Wishlist</h1>
      <WishlistView />
    </div>
  );
}
