import { z } from "zod";
import { route, badRequest } from "@/lib/api";
import { rateLimit, verifyOrderEmail } from "@/server/orders";

/** A guest proves they own an order with its number and e-mail. The answer never says which of the two was wrong. */
export const POST = route({ auth: "none", body: z.object({ number: z.string().trim().min(5, "Enter your order number.").max(30), email: z.string().trim().email("Enter the email used for the order.") }) }, async ({ body, req }) => {
  if (!rateLimit("track:" + (req.headers.get("x-forwarded-for") ?? "local"), 10, 10 * 60_000)) throw badRequest("Too many attempts. Please try again in a few minutes.");
  if (!(await verifyOrderEmail(body.number, body.email))) throw badRequest("We could not find an order with those details.");
  return { ok: true, number: body.number.trim().toUpperCase() };
});
