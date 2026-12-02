import { z } from "zod";
import { route, badRequest } from "@/lib/api";
import { cartLineSchema } from "@/features/checkout/schema";
import { priceCart } from "@/server/pricing";
import { rateLimit } from "@/server/orders";

/** Applies a coupon to the cart and returns the computed discount and totals, or an error message for an invalid code. */
export const POST = route({ auth: "none", body: z.object({ code: z.string().trim().min(1, "Enter a coupon code.").max(40), lines: z.array(cartLineSchema).max(50) }) }, async ({ body, req }) => {
  if (!rateLimit("coupon:" + (req.headers.get("x-forwarded-for") ?? "local"), 30, 60_000)) throw badRequest("Too many tries. Please wait a minute.");
  const p = await priceCart(body.lines, body.code);
  if (p.couponError) throw badRequest(p.couponError, { code: p.couponError });
  return p;
});
