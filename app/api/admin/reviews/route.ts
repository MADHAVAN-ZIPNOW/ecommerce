import { db } from "@/lib/db";
import { route } from "@/lib/api";

export const dynamic = "force-dynamic";

export const GET = route({ auth: "admin" }, async () => {
  const rows = await db.review.findMany({ orderBy: { createdAt: "desc" }, take: 1000, include: { product: { select: { name: true } }, user: { select: { name: true, email: true } } } });
  return { items: rows.map((r) => ({ id: r.id, rating: r.rating, title: r.title, comment: r.comment, approved: r.approved, createdAt: r.createdAt, product: r.product.name, user: r.user.name, email: r.user.email })) };
});
