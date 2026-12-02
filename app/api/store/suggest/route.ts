import { route } from "@/lib/api";
import { listProducts } from "@/server/catalog";

export const GET = route({ auth: "none" }, async ({ query }) => {
  const q = (query.get("q") ?? "").trim().slice(0, 80);
  if (q.length < 2) return { items: [] };
  const r = await listProducts({ search: q, size: 6, sort: "popular" });
  return { items: r.items.map((p) => ({ name: p.name, slug: p.slug, price: p.price, image: p.image })) };
});
