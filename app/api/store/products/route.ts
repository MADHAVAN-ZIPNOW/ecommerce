import { route } from "@/lib/api";
import { listProducts, type ListQuery } from "@/server/catalog";

const num = (v: string | null) => { const n = v ? Number(v) : NaN; return Number.isFinite(n) ? n : undefined; };
const SORTS = ["new", "popular", "price-asc", "price-desc", "rating"] as const;

/** Public product list. Same filters as the shop: q, category, sort, min, max, inStock, featured, bestSeller, ids (comma list), exclude, page, size. */
export const GET = route({ auth: "none" }, async ({ query }) => {
  const sort = query.get("sort");
  const ids = query.get("ids")?.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 100);
  if (query.has("ids") && !ids?.length) return { items: [], total: 0, page: 1, size: 12 };
  const q: ListQuery = {
    search: query.get("q")?.trim().slice(0, 100) || undefined, category: query.get("category") || undefined,
    sort: (SORTS as readonly string[]).includes(sort ?? "") ? (sort as ListQuery["sort"]) : undefined,
    min: num(query.get("min")), max: num(query.get("max")), inStock: query.get("inStock") === "1" || query.get("inStock") === "true",
    featured: query.get("featured") === "1", bestSeller: query.get("bestSeller") === "1", ids, exclude: query.get("exclude") || undefined,
    page: num(query.get("page")), size: ids ? 100 : num(query.get("size")),
  };
  return listProducts(q);
});
