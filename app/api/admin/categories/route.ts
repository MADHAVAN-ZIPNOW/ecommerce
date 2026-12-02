import { db } from "@/lib/db";
import { audit, badRequest, route } from "@/lib/api";
import { categorySchema } from "@/features/admin/schemas";
import { uniqueSlug } from "@/server/admin";
import type { z } from "zod";

export const dynamic = "force-dynamic";

export const GET = route({ auth: "admin" }, async () => {
  const rows = await db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], include: { _count: { select: { products: true } } } });
  return { items: rows.map((c) => ({ id: c.id, name: c.name, slug: c.slug, imageId: c.imageId, sortOrder: c.sortOrder, active: c.active, products: c._count.products })) };
});

export const POST = route<z.infer<typeof categorySchema>>({ auth: "admin", body: categorySchema }, async ({ user, body }) => {
  if (await db.category.findFirst({ where: { name: { equals: body.name, mode: "insensitive" } } })) throw badRequest("A category with this name exists.", { name: "A category with this name already exists." });
  const last = await db.category.aggregate({ _max: { sortOrder: true } });
  const c = await db.category.create({ data: { name: body.name, slug: await uniqueSlug("category", body.name), imageId: body.imageId, active: body.active, sortOrder: (last._max.sortOrder ?? 0) + 1 } });
  await audit(user, "category.create", "Category", c.id, c.name);
  return { id: c.id };
});
