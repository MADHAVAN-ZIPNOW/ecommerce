"use client";
import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/client";
import { useShop } from "@/components/providers";
import type { Priced } from "@/server/pricing";

const KEY = "ls_coupon";
export const readCoupon = () => { try { return localStorage.getItem(KEY) ?? ""; } catch { return ""; } };
export const saveCoupon = (c: string) => { try { c ? localStorage.setItem(KEY, c) : localStorage.removeItem(KEY); } catch { /* storage may be blocked */ } };

/** The cart lines from this device, priced by the server (the browser never decides a price). */
export function useCartPricing() {
  const { cart, ready } = useShop();
  const [coupon, setCouponState] = React.useState("");
  const [couponLoaded, setLoaded] = React.useState(false);
  React.useEffect(() => { setCouponState(readCoupon()); setLoaded(true); }, []);
  const setCoupon = (c: string) => { saveCoupon(c); setCouponState(c); };
  const lines = cart.map((l) => `${l.id}:${l.qty}`).join(",");
  const q = useQuery({
    queryKey: ["cart-price", lines, coupon],
    enabled: ready && couponLoaded && cart.length > 0,
    queryFn: () => api.get<Priced>(`/api/store/cart?lines=${encodeURIComponent(lines)}&coupon=${encodeURIComponent(coupon)}`),
    placeholderData: (p) => p,
  });
  return { cart, ready: ready && couponLoaded, coupon, setCoupon, priced: q.data, loading: q.isLoading, fetching: q.isFetching, error: q.error as Error | null, refetch: q.refetch };
}
