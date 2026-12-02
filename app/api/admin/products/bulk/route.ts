import { z } from "zod";
import { db } from "@/lib/db";
import { audit, badRequest, route } from "@/lib/api";

const schema = z.object({
  ids: z.array(z.string()).min(1, "Select at least one product.").max(500),
  action: z.enum(["activate", "deactivate", "delete", "category", "featured", "unfeatured", "bestseller", "unbestseller"]),
  categoryId: z.string().optional(),
});

export const POST = route<z.infer<typeof schema>>({ auth: "admin", body: schema }, async ({ user, body }) => {
  const where = { id: { in: body.ids } };
  let message = "";
  switch (body.action) {
    case "activate": case "deactivate": {
      const r = await db.product.updateMany({ where, data: { active: body.action === "activate" } });
      message = `${r.count} product(s) ${body.action}d.`; break;
    }
    case "featured": case "unfeatured": { const r = await db.product.updateMany({ where, data: { featured: body.action === "featured" } }); message = `${r.count} product(s) updated.`; break; }
    case "bestseller": case "unbestseller": { const r = await db.product.updateMany({ where, data: { bestSeller: body.action === "bestseller" } }); message = `${r.count} product(s) updated.`; break; }
    case "category": {
      if (!body.categoryId || !(await db.category.findUnique({ where: { id: body.categoryId } }))) throw badRequest("Choose a category.");
      const r = await db.product.updateMany({ where, data: { categoryId: body.categoryId } });
      message = `${r.count} product(s) moved.`; break;
    }
    case "delete": {
      const used = await db.orderItem.findMany({ where: { productId: { in: body.ids } }, select: { productId: true }, distinct: ["productId"] });
      const usedIds = used.map((u) => u.productId!).filter(Boolean);
      const free = body.ids.filter((i) => !usedIds.includes(i));
      if (usedIds.length) await db.product.updateMany({ where: { id: { in: usedIds } }, data: { active: false } });
      const r = await db.product.deleteMany({ where: { id: { in: free } } });
      message = `${r.count} deleted.` + (usedIds.length ? ` ${usedIds.length} appear in past orders, so they were hidden instead of deleted.` : "");
      break;
    }
  }
  await audit(user, `product.bulk.${body.action}`, "Product", "", `${body.ids.length} products. ${message}`);
  return { message };
});
