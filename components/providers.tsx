"use client";
import * as React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster, toast } from "sonner";
import type { SessionUser } from "@/lib/session";

/* ---------- who is signed in ---------- */
const UserContext = React.createContext<SessionUser | null>(null);
export const useUser = () => React.useContext(UserContext);
export function UserProvider({ user, children }: { user: SessionUser | null; children: React.ReactNode }) {
  return <UserContext.Provider value={user}>{children}</UserContext.Provider>;
}

/* ---------- cart and wishlist: kept on the shopper's own device (works without signing in); prices are always re-checked on the server at checkout ---------- */
export type CartLine = { id: string; qty: number };
type Shop = {
  cart: CartLine[];
  wishlist: string[];
  count: number;
  ready: boolean;
  addToCart: (id: string, qty?: number, name?: string) => void;
  setQty: (id: string, qty: number) => void;
  removeFromCart: (id: string) => void;
  clearCart: () => void;
  toggleWish: (id: string) => boolean;
  inWish: (id: string) => boolean;
};
const ShopContext = React.createContext<Shop | null>(null);
export const useShop = () => {
  const c = React.useContext(ShopContext);
  if (!c) throw new Error("useShop outside of the store");
  return c;
};
const read = <T,>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(k) ?? "") as T; } catch { return d; } };

function ShopProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = React.useState<CartLine[]>([]);
  const [wishlist, setWishlist] = React.useState<string[]>([]);
  const [ready, setReady] = React.useState(false);
  React.useEffect(() => { setCart(read("ls_cart", [])); setWishlist(read("ls_wish", [])); setReady(true); }, []);
  React.useEffect(() => { if (ready) try { localStorage.setItem("ls_cart", JSON.stringify(cart)); } catch { /* storage may be blocked */ } }, [cart, ready]);
  React.useEffect(() => { if (ready) try { localStorage.setItem("ls_wish", JSON.stringify(wishlist)); } catch { /* ignore */ } }, [wishlist, ready]);
  React.useEffect(() => {                                   // the cart stays in step across open tabs
    const f = (e: StorageEvent) => { if (e.key === "ls_cart") setCart(read("ls_cart", [])); if (e.key === "ls_wish") setWishlist(read("ls_wish", [])); };
    window.addEventListener("storage", f);
    return () => window.removeEventListener("storage", f);
  }, []);

  const value = React.useMemo<Shop>(() => ({
    cart, wishlist, ready, count: cart.reduce((n, l) => n + l.qty, 0),
    addToCart: (id, qty = 1, name) => {
      setCart((c) => (c.some((l) => l.id === id) ? c.map((l) => (l.id === id ? { ...l, qty: Math.min(20, l.qty + qty) } : l)) : [...c, { id, qty }]));
      toast.success(name ? `${name} added to your cart` : "Added to your cart");
    },
    setQty: (id, qty) => setCart((c) => (qty <= 0 ? c.filter((l) => l.id !== id) : c.map((l) => (l.id === id ? { ...l, qty: Math.min(20, qty) } : l)))),
    removeFromCart: (id) => setCart((c) => c.filter((l) => l.id !== id)),
    clearCart: () => setCart([]),
    toggleWish: (id) => {
      const had = wishlist.includes(id);
      setWishlist((w) => (had ? w.filter((x) => x !== id) : [...w, id]));
      toast(had ? "Removed from your wishlist" : "Saved to your wishlist");
      return !had;
    },
    inWish: (id) => wishlist.includes(id),
  }), [cart, wishlist, ready]);
  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = React.useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 15_000, retry: 1, refetchOnWindowFocus: false } } }));
  return (
    <QueryClientProvider client={client}>
      <ShopProvider>{children}</ShopProvider>
      <Toaster position="top-center" richColors closeButton />
    </QueryClientProvider>
  );
}
