import { z } from "zod";
import { db } from "@/lib/db";
import { audit, badRequest, notFound, route } from "@/lib/api";
import { productSchema, type ProductInput } from "@/features/admin/schemas";
import { slugify } from "@/lib/utils";

export const dynamic = "force-dynamic";
type P = { id: string };

export const GET = route<unknown, P>({ auth: "admin" }, async ({ params }) => {
  const p = await db.product.findUnique({ where: { id: params.id }, include: { images: { orderBy: { sortOrder: "asc" } } } });
  if (!p) throw notFound("Product not found.");
  return { ...p, images: p.images.map((i) => i.assetId), specs: Array.isArray(p.specs) ? p.specs : [] };
});

export const PUT = route<ProductInput, P>({ auth: "admin", body: productSchema }, async ({ user, body, params }) => {
  const cur = await db.product.findUnique({ where: { id: params.id } });
  if (!cur) throw notFound("Product not found.");
  if (!(await db.category.findUnique({ where: { id: body.categoryId } }))) throw badRequest("Choose a category.", { categoryId: "That category no longer exists." });
  const sku = body.sku || cur.sku;
  const dupSku = await db.product.findFirst({ where: { sku, NOT: { id: cur.id } } });
  if (dupSku) throw badRequest("That SKU is already used.", { sku: "That SKU is already used by another product." });
  const slug = slugify(body.slug || body.name);
  const dupSlug = await db.product.findFirst({ where: { slug, NOT: { id: cur.id } } });
  if (dupSlug) throw badRequest("That web address is already used.", { slug: "That web address is already used by another product." });
  await db.$transaction([
    db.productImage.deleteMany({ where: { productId: cur.id } }),
    db.product.update({
      where: { id: cur.id },
      data: {
        name: body.name, slug, description: body.description, brand: body.brand, sku, price: body.price, comparePrice: body.comparePrice, stock: body.stock,
        categoryId: body.categoryId, featured: body.featured, bestSeller: body.bestSeller, active: body.active, specs: body.specs.filter((s) => s.label && s.value),
        images: { create: body.images.map((assetId, i) => ({ assetId, sortOrder: i })) },
      },
    }),
  ]);
  await audit(user, "product.update", "Product", cur.id, `${body.name} (${sku})`);
  return { ok: true };
});

/** Quick edit from the table: price and/or stock only. */
const quick = z.object({ price: z.number().int().min(100, "Price must be at least ₹1.").max(100_000_000).optional(), stock: z.number().int().min(0, "Stock cannot be negative.").max(1_000_000).optional() });
export const PATCH = route<z.infer<typeof quick>, P>({ auth: "admin", body: quick }, async ({ user, body, params }) => {
  const cur = await db.product.findUnique({ where: { id: params.id } });
  if (!cur) throw notFound("Product not found.");
  if (body.price !== undefined && cur.comparePrice != null && cur.comparePrice <= body.price) throw badRequest("The price must stay below the compare-at price. Edit the product to change both.", { price: "Must be below the compare-at price." });
  const p = await db.product.update({ where: { id: cur.id }, data: { price: body.price, stock: body.stock } });
  await audit(user, "product.quick", "Product", cur.id, `${cur.name}: price ${cur.price} to ${p.price}, stock ${cur.stock} to ${p.stock}`);
  return { price: p.price, stock: p.stock };
});

export const DELETE = route<unknown, P>({ auth: "admin" }, async ({ user, params }) => {
  const cur = await db.product.findUnique({ where: { id: params.id }, include: { _count: { select: { orderItems: true } } } });
  if (!cur) throw notFound("Product not found.");
  if (cur._count.orderItems > 0) {
    await db.product.update({ where: { id: cur.id }, data: { active: false } });
    await audit(user, "product.deactivate", "Product", cur.id, `${cur.name}: in orders, hidden instead of deleted`);
    return { deactivated: true, message: "This product appears in past orders, so it was hidden from the store instead of deleted. Order history stays intact." };
  }
  await db.product.delete({ where: { id: cur.id } });
  await audit(user, "product.delete", "Product", cur.id, `${cur.name} (${cur.sku})`);
  return { deleted: true, message: "Product deleted." };
});
