import { db } from "@/lib/db";

export type ReviewView = { id: string; rating: number; title: string; comment: string; name: string; createdAt: string; verified: boolean; mine: boolean };
export type ReviewSummary = { avg: number; count: number; dist: Record<1 | 2 | 3 | 4 | 5, number> };

/** Reviews of a product, the rating summary, and the signed-in shopper's own review (if any). */
export async function getReviews(productId: string, userId?: string | null) {
  const rows = await db.review.findMany({ where: { productId, approved: true }, orderBy: { createdAt: "desc" }, take: 200, include: { user: { select: { name: true } } } });
  const buyers = rows.length
    ? await db.orderItem.findMany({ where: { productId, order: { userId: { in: rows.map((r) => r.userId) }, status: { not: "CANCELLED" } } }, select: { order: { select: { userId: true } } } })
    : [];
  const verified = new Set(buyers.map((b) => b.order.userId));
  const dist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } as ReviewSummary["dist"];
  let sum = 0;
  for (const r of rows) { dist[r.rating as 1] = (dist[r.rating as 1] ?? 0) + 1; sum += r.rating; }
  const items: ReviewView[] = rows.map((r) => ({
    id: r.id, rating: r.rating, title: r.title, comment: r.comment, name: r.user.name, createdAt: r.createdAt.toISOString(), verified: verified.has(r.userId), mine: r.userId === userId,
  }));
  const summary: ReviewSummary = { avg: rows.length ? Math.round((sum / rows.length) * 10) / 10 : 0, count: rows.length, dist };
  return { items, summary };
}

/** One review per shopper per product: saving again replaces the earlier one. */
export async function saveReview(productId: string, userId: string, d: { rating: number; title: string; comment: string }) {
  return db.review.upsert({
    where: { productId_userId: { productId, userId } },
    update: { ...d, createdAt: new Date(), approved: true },
    create: { productId, userId, ...d },
  });
}
