import type { z } from "zod";
import { db } from "@/lib/db";
import { audit, route } from "@/lib/api";
import { bannerSchema } from "@/features/admin/schemas";

export const dynamic = "force-dynamic";

export const GET = route({ auth: "admin" }, async () => ({ items: await db.banner.findMany({ orderBy: [{ kind: "asc" }, { sortOrder: "asc" }] }) }));

export const POST = route<z.infer<typeof bannerSchema>>({ auth: "admin", body: bannerSchema }, async ({ user, body }) => {
  const b = await db.banner.create({ data: body });
  await audit(user, "banner.create", "Banner", b.id, `${b.kind}: ${b.title}`);
  return { id: b.id };
});
