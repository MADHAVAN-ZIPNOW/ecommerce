import { z } from "zod";
import { db } from "@/lib/db";
import { audit, route } from "@/lib/api";
import { toPaise } from "@/lib/utils";
import { suggestSku, uniqueSlug } from "@/server/admin";

const row = z.object({
  name: z.string().default(""), sku: z.string().default(""), price: z.string().default(""), comparePrice: z.string().default(""),
  stock: z.string().default(""), category: z.string().default(""), brand: z.string().default(""), description: z.string().default(""),
});
const schema = z.object({ rows: z.array(row).min(1, "The file has no rows.").max(1000, "Up to 1000 rows at a time."), commit: z.boolean().default(false) });

const num = (v: string) => (v.trim() === "" ? NaN : Number(v.replace(/[₹,\s]/g, "")));

/** Checks every row. With commit=true, rows with no problem are saved (existing SKUs are updated, missing categories are created). */
export const POST = route<z.infer<typeof schema>>({ auth: "admin", body: schema }, async ({ user, body }) => {
  const results = body.rows.map((r, i) => {
    const errors: string[] = [];
    if (r.name.trim().length < 2) errors.push("Name is missing.");
    const price = num(r.price);
    if (!(price >= 1)) errors.push("Price must be a number of at least 1.");
    const cmp = r.comparePrice.trim() === "" ? null : num(r.comparePrice);
    if (cmp !== null && !(cmp > price)) errors.push("Compare price must be higher than the price.");
    const stock = r.stock.trim() === "" ? 0 : num(r.stock);
    if (!Number.isInteger(stock) || stock < 0) errors.push("Stock must be a whole number, 0 or more.");
    if (!r.category.trim()) errors.push("Category is missing.");
    return { line: i + 2, errors, r, price, cmp, stock };
  });
  const seen = new Set<string>();
  for (const x of results) {
    const k = x.r.sku.trim().toLowerCase();
    if (k) { if (seen.has(k)) x.errors.push("SKU is repeated in this file."); seen.add(k); }
  }
  const ok = results.filter((x) => x.errors.length === 0);
  let created = 0, updated = 0;
  if (body.commit) {
    for (const x of ok) {
      const catName = x.r.category.trim();
      let cat = await db.category.findFirst({ where: { name: { equals: catName, mode: "insensitive" } } });
      if (!cat) cat = await db.category.create({ data: { name: catName, slug: await uniqueSlug("category", catName), sortOrder: (await db.category.count()) } });
      const data = { name: x.r.name.trim(), price: toPaise(x.price), comparePrice: x.cmp === null ? null : toPaise(x.cmp), stock: x.stock, categoryId: cat.id, brand: x.r.brand.trim(), description: x.r.description };
      const sku = x.r.sku.trim();
      const existing = sku ? await db.product.findUnique({ where: { sku } }) : null;
      if (existing) { await db.product.update({ where: { id: existing.id }, data }); updated++; }
      else { await db.product.create({ data: { ...data, sku: sku || (await suggestSku()), slug: await uniqueSlug("product", data.name) } }); created++; }
    }
    await audit(user, "product.import", "Product", "", `${created} created, ${updated} updated, ${results.length - ok.length} skipped`);
  }
  return { total: results.length, valid: ok.length, created, updated, rows: results.map((x) => ({ line: x.line, name: x.r.name, errors: x.errors })) };
});
