import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { audit, badRequest, route } from "@/lib/api";
import { productSchema, type ProductInput } from "@/features/admin/schemas";
import { slugify } from "@/lib/utils";
import { suggestSku, uniqueSlug } from "@/server/admin";

export const dynamic = "force-dynamic";

export const GET = route({ auth: "admin" }, async ({ query }) => {
  if (query.get("suggestSku")) return { sku: await suggestSku() };
  const rows = await db.product.findMany({ orderBy: { createdAt: "desc" }, include: { category: { select: { name: true } }, images: { orderBy: { sortOrder: "asc" }, take: 1 } } });
  return {
    items: rows.map((p) => ({
      id: p.id, name: p.name, slug: p.slug, sku: p.sku, brand: p.brand, price: p.price, comparePrice: p.comparePrice, stock: p.stock, active: p.active,
      featured: p.featured, bestSeller: p.bestSeller, categoryId: p.categoryId, category: p.category.name, image: p.images[0]?.assetId ?? null,
    })),
  };
});

export const POST = route<ProductInput>({ auth: "admin", body: productSchema }, async ({ user, body }) => {
  if (!(await db.category.findUnique({ where: { id: body.categoryId } }))) throw badRequest("Choose a category.", { categoryId: "That category no longer exists." });
  const sku = body.sku || (await suggestSku());
  if (await db.product.findUnique({ where: { sku } })) throw badRequest("That SKU is already used.", { sku: "That SKU is already used." });
  let slug: string;
  if (body.slug) {
    slug = slugify(body.slug);
    if (await db.product.findUnique({ where: { slug } })) throw badRequest("That web address is already used.", { slug: "That web address is already used." });
  } else slug = await uniqueSlug("product", body.name);
  try {
    const p = await db.product.create({
      data: {
        name: body.name, slug, description: body.description, brand: body.brand, sku, price: body.price, comparePrice: body.comparePrice, stock: body.stock,
        categoryId: body.categoryId, featured: body.featured, bestSeller: body.bestSeller, active: body.active, specs: body.specs.filter((s) => s.label && s.value),
        images: { create: body.images.map((assetId, i) => ({ assetId, sortOrder: i })) },
      },
    });
    await audit(user, "product.create", "Product", p.id, `${p.name} (${p.sku})`);
    return { id: p.id };
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw badRequest("That slug or SKU is already used.");
    throw e;
  }
});

