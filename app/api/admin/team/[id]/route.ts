import { z } from "zod";
import { db } from "@/lib/db";
import { audit, badRequest, notFound, route } from "@/lib/api";
import { assertNotLastAdmin } from "@/server/admin";

const schema = z.object({ role: z.enum(["ADMIN", "CUSTOMER"]) });
/** Promote a customer to admin, or demote an admin. Nobody can demote themself and the last admin can never be demoted. */
export const PATCH = route<z.infer<typeof schema>, { id: string }>({ auth: "admin", body: schema }, async ({ user, body, params }) => {
  const u = await db.user.findUnique({ where: { id: params.id } });
  if (!u) throw notFound("User not found.");
  if (u.role === body.role) return { ok: true };
  if (body.role === "CUSTOMER") {
    if (u.id === user!.uid) throw badRequest("You cannot remove your own admin access.");
    await assertNotLastAdmin(u.id, "demoted");
  } else if (!u.active) throw badRequest("Activate this account before making it an admin.");
  await db.user.update({ where: { id: u.id }, data: { role: body.role } });
  await audit(user, body.role === "ADMIN" ? "admin.promote" : "admin.demote", "User", u.id, u.email);
  return { ok: true };
});
