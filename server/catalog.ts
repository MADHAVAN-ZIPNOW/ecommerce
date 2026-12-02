import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";

/** What a product card needs. Prices are in paise. `image` is an Asset id (show it at /api/images/<id>) or null. */
export type ProductCardData = {
  id: string; slug: string; name: string; brand: string; price: number; comparePrice: number | null; image: string | null;
  rating: number; reviews: number; stock: number; bestSeller: boolean; featured: boolean; category: string;
};

export type ListQuery = {
  search?: string; category?: string; sort?: "new" | "popular" | "price-asc" | "price-desc" | "rating"; min?: number; max?: number;
  featured?: boolean; bestSeller?: boolean; inStock?: boolean; ids?: string[]; exclude?: string; page?: number; size?: number; includeInactive?: boolean;
};

const withImage = { images: { orderBy: { sortOrder: "asc" as const }, take: 1 }, category: { select: { name: true } } };

async function ratings(ids: string[]) {
  if (!ids.length) return new Map<string, { avg: number; n: number }>();
  const rows = await db.review.groupBy({ by: ["productId"], where: { productId: { in: ids }, approved: true }, _avg: { rating: true }, _count: true });
  return new Map(rows.map((r) => [r.productId, { avg: Math.round((r._avg.rating ?? 0) * 10) / 10, n: r._count }]));
}

type Row = Prisma.ProductGetPayload<{ include: typeof withImage }>;
const toCard = (p: Row, r: Map<string, { avg: number; n: number }>): ProductCardData => ({
  id: p.id, slug: p.slug, name: p.name, brand: p.brand, price: p.price, comparePrice: p.comparePrice, image: p.images[0]?.assetId ?? null,
  rating: r.get(p.id)?.avg ?? 0, reviews: r.get(p.id)?.n ?? 0, stock: p.stock, bestSeller: p.bestSeller, featured: p.featured, category: p.category.name,
});

/** The product list for the shop, search, category pages, home sections and the wishlist. */
export async function listProducts(q: ListQuery = {}): Promise<{ items: ProductCardData[]; total: number; page: number; size: number }> {
  const size = Math.min(60, Math.max(1, q.size ?? 12));
  const page = Math.max(1, q.page ?? 1);
  const where: Prisma.ProductWhereInput = { active: q.includeInactive ? undefined : true };
  if (q.search) where.OR = [{ name: { contains: q.search, mode: "insensitive" } }, { brand: { contains: q.search, mode: "insensitive" } }, { description: { contains: q.search, mode: "insensitive" } }, { sku: { contains: q.search, mode: "insensitive" } }];
  if (q.category) where.category = { slug: q.category };
  if (q.min || q.max) where.price = { gte: q.min ?? undefined, lte: q.max ?? undefined };
  if (q.featured) where.featured = true;
  if (q.bestSeller) where.bestSeller = true;
  if (q.inStock) where.stock = { gt: 0 };
  if (q.ids) where.id = { in: q.ids };
  if (q.exclude) where.id = { ...(typeof where.id === "object" ? where.id : {}), not: q.exclude };
  const orderBy: Prisma.ProductOrderByWithRelationInput[] =
    q.sort === "price-asc" ? [{ price: "asc" }] : q.sort === "price-desc" ? [{ price: "desc" }] : q.sort === "popular" ? [{ bestSeller: "desc" }, { createdAt: "desc" }] : [{ createdAt: "desc" }];
  const [total, rows] = await Promise.all([
    db.product.count({ where }),
    db.product.findMany({ where, orderBy, skip: (page - 1) * size, take: size, include: withImage }),
  ]);
  const r = await ratings(rows.map((x) => x.id));
  let items = rows.map((p) => toCard(p, r));
  if (q.sort === "rating") items = items.sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
  return { items, total, page, size };
}

export type ProductDetail = ProductCardData & {
  description: string; sku: string; images: string[]; specs: { label: string; value: string }[]; categorySlug: string; categoryId: string; createdAt: Date;
};
export async function getProduct(slug: string): Promise<ProductDetail | null> {
  const p = await db.product.findFirst({ where: { slug, active: true }, include: { images: { orderBy: { sortOrder: "asc" } }, category: true } });
  if (!p) return null;
  const r = await ratings([p.id]);
  const card = toCard({ ...p, images: p.images.slice(0, 1), category: { name: p.category.name } }, r);
  const specs = Array.isArray(p.specs) ? (p.specs as { label?: string; value?: string }[]).filter((s) => s?.label && s?.value).map((s) => ({ label: String(s.label), value: String(s.value) })) : [];
  return { ...card, description: p.description, sku: p.sku, images: p.images.map((i) => i.assetId), specs, categorySlug: p.category.slug, categoryId: p.categoryId, createdAt: p.createdAt };
}

export async function listCategories(includeEmpty = false) {
  const rows = await db.category.findMany({ where: { active: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }], include: { _count: { select: { products: { where: { active: true } } } } } });
  return rows.filter((c) => includeEmpty || c._count.products > 0).map((c) => ({ id: c.id, name: c.name, slug: c.slug, imageId: c.imageId, count: c._count.products }));
}
