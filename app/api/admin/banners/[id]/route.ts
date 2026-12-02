import type { z } from "zod";
import { db } from "@/lib/db";
import { audit, notFound, route } from "@/lib/api";
import { bannerSchema } from "@/features/admin/schemas";

type P = { id: string };
export const PUT = route<z.infer<typeof bannerSchema>, P>({ auth: "admin", body: bannerSchema }, async ({ user, body, params }) => {
  if (!(await db.banner.findUnique({ where: { id: params.id } }))) throw notFound("Banner not found.");
  await db.banner.update({ where: { id: params.id }, data: body });
  await audit(user, "banner.update", "Banner", params.id, body.title);
  return { ok: true };
});
export const DELETE = route<unknown, P>({ auth: "admin" }, async ({ user, params }) => {
  const cur = await db.banner.findUnique({ where: { id: params.id } });
  if (!cur) throw notFound("Banner not found.");
  await db.banner.delete({ where: { id: cur.id } });
  await audit(user, "banner.delete", "Banner", cur.id, cur.title);
  return { ok: true };
});
