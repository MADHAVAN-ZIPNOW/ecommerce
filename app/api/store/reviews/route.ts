import { z } from "zod";
import { badRequest, notFound, route } from "@/lib/api";
import { db } from "@/lib/db";
import { getReviews, saveReview } from "@/server/reviews";

export const GET = route({ auth: "none" }, async ({ user, query }) => {
  const productId = query.get("productId");
  if (!productId) throw badRequest("productId is required.");
  return getReviews(productId, user?.uid);
});

const schema = z.object({
  productId: z.string().min(1),
  rating: z.number({ error: "Please choose a rating." }).int().min(1, "Please choose a rating from 1 to 5.").max(5, "Please choose a rating from 1 to 5."),
  title: z.string().trim().max(100, "Keep the title under 100 characters.").default(""),
  comment: z.string().trim().max(2000, "Keep the review under 2000 characters.").default(""),
});

export const POST = route({ auth: "user", body: schema }, async ({ user, body }) => {
  const p = await db.product.findFirst({ where: { id: body.productId, active: true }, select: { id: true } });
  if (!p) throw notFound("That product was not found.");
  await saveReview(p.id, user!.uid, { rating: body.rating, title: body.title, comment: body.comment });
  return getReviews(p.id, user!.uid);
});
