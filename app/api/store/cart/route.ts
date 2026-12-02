import { route } from "@/lib/api";
import { priceCart, type InLine } from "@/server/pricing";

/** GET /api/store/cart?lines=id:qty,id:qty&coupon=CODE : priced from the database, public. */
export const GET = route({ auth: "none" }, async ({ query }) => {
  const lines: InLine[] = [];
  for (const part of (query.get("lines") ?? "").split(",").slice(0, 50)) {
    const [id, q] = part.split(":");
    const qty = Math.floor(Number(q));
    if (id && id.length <= 40 && Number.isFinite(qty)) lines.push({ id, qty: Math.max(1, Math.min(99, qty)) });
  }
  return priceCart(lines, (query.get("coupon") ?? "").slice(0, 40));
});
