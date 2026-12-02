import type { z } from "zod";
import { db } from "@/lib/db";
import { audit, badRequest, route } from "@/lib/api";
import { couponSchema } from "@/features/admin/schemas";

export const dynamic = "force-dynamic";

export const GET = route({ auth: "admin" }, async () => ({ items: await db.coupon.findMany({ orderBy: { code: "asc" } }) }));

export const POST = route<z.infer<typeof couponSchema>>({ auth: "admin", body: couponSchema }, async ({ user, body }) => {
  if (await db.coupon.findUnique({ where: { code: body.code } })) throw badRequest("That code exists.", { code: "That code already exists." });
  const c = await db.coupon.create({ data: { ...body, expiresAt: body.expiresAt ? new Date(body.expiresAt) : null } });
  await audit(user, "coupon.create", "Coupon", c.id, c.code);
  return { id: c.id };
});
