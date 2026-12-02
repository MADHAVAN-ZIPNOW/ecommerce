import { z } from "zod";
import { db } from "@/lib/db";
import { audit, badRequest, notFound, route } from "@/lib/api";
import { categorySchema } from "@/features/admin/schemas";
import { uniqueSlug } from "@/server/admin";

type P = { id: string };

export const PUT = route<z.infer<typeof categorySchema>, P>({ auth: "admin", body: categorySchema }, async ({ user, body, params }) => {
  const cur = await db.category.findUnique({ where: { id: params.id } });
  if (!cur) throw notFound("Category not found.");
  if (await db.category.findFirst({ where: { name: { equals: body.name, mode: "insensitive" }, NOT: { id: cur.id } } })) throw badRequest("A category with this name exists.", { name: "A category with this name already exists." });
  const slug = body.name === cur.name ? cur.slug : await uniqueSlug("category", body.name, cur.id);
  await db.category.update({ where: { id: cur.id }, data: { name: body.name, slug, imageId: body.imageId, active: body.active } });
  await audit(user, "category.update", "Category", cur.id, body.name);
  return { ok: true };
});

const move = z.object({ dir: z.enum(["up", "down"]) });
/** Moves a category one place up or down by swapping its position with the neighbour. */
export const PATCH = route<z.infer<typeof move>, P>({ auth: "admin", body: move }, async ({ user, body, params }) => {
  const all = await db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
  const i = all.findIndex((c) => c.id === params.id);
  if (i < 0) throw notFound("Category not found.");
  const j = body.dir === "up" ? i - 1 : i + 1;
  if (j < 0 || j >= all.length) return { ok: true };
  [all[i], all[j]] = [all[j]!, all[i]!];
  await db.$transaction(all.map((c, n) => db.category.update({ where: { id: c.id }, data: { sortOrder: n + 1 } })));
  await audit(user, "category.move", "Category", params.id, body.dir);
  return { ok: true };
});

export const DELETE = route<unknown, P>({ auth: "admin" }, async ({ user, params }) => {
  const cur = await db.category.findUnique({ where: { id: params.id }, include: { _count: { select: { products: true } } } });
  if (!cur) throw notFound("Category not found.");
  if (cur._count.products > 0) throw badRequest(`"${cur.name}" has ${cur._count.products} product(s). Move or delete them first, or hide the category instead.`);
  await db.category.delete({ where: { id: cur.id } });
  await audit(user, "category.delete", "Category", cur.id, cur.name);
  return { ok: true };
});
