import type { z } from "zod";
import { db } from "@/lib/db";
import { audit, badRequest, notFound, route } from "@/lib/api";
import { couponSchema } from "@/features/admin/schemas";

type P = { id: string };
export const PUT = route<z.infer<typeof couponSchema>, P>({ auth: "admin", body: couponSchema }, async ({ user, body, params }) => {
  const cur = await db.coupon.findUnique({ where: { id: params.id } });
  if (!cur) throw notFound("Coupon not found.");
  if (await db.coupon.findFirst({ where: { code: body.code, NOT: { id: cur.id } } })) throw badRequest("That code exists.", { code: "That code already exists." });
  await db.coupon.update({ where: { id: cur.id }, data: { ...body, expiresAt: body.expiresAt ? new Date(body.expiresAt) : null } });
  await audit(user, "coupon.update", "Coupon", cur.id, body.code);
  return { ok: true };
});
export const DELETE = route<unknown, P>({ auth: "admin" }, async ({ user, params }) => {
  const cur = await db.coupon.findUnique({ where: { id: params.id } });
  if (!cur) throw notFound("Coupon not found.");
  await db.coupon.delete({ where: { id: cur.id } });
  await audit(user, "coupon.delete", "Coupon", cur.id, cur.code);
  return { ok: true };
});
