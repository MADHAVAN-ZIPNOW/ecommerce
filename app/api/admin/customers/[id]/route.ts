import { z } from "zod";
import { db } from "@/lib/db";
import { audit, badRequest, notFound, route } from "@/lib/api";
import { assertNotLastAdmin } from "@/server/admin";

export const dynamic = "force-dynamic";
type P = { id: string };

export const GET = route<unknown, P>({ auth: "admin" }, async ({ params }) => {
  const u = await db.user.findUnique({ where: { id: params.id }, select: { id: true, name: true, email: true, phone: true, role: true, active: true, createdAt: true, lastLoginAt: true, addresses: true } });
  if (!u) throw notFound("Customer not found.");
  const orders = await db.order.findMany({ where: { userId: u.id }, orderBy: { createdAt: "desc" }, take: 50, select: { id: true, number: true, status: true, total: true, createdAt: true } });
  return { ...u, orders };
});

const schema = z.object({ active: z.boolean() });
export const PATCH = route<z.infer<typeof schema>, P>({ auth: "admin", body: schema }, async ({ user, body, params }) => {
  const u = await db.user.findUnique({ where: { id: params.id } });
  if (!u) throw notFound("Customer not found.");
  if (!body.active) {
    if (u.id === user!.uid) throw badRequest("You cannot deactivate your own account.");
    await assertNotLastAdmin(u.id, "deactivated");
  }
  await db.user.update({ where: { id: u.id }, data: { active: body.active } });
  await audit(user, body.active ? "user.activate" : "user.deactivate", "User", u.id, u.email);
  return { ok: true };
});
