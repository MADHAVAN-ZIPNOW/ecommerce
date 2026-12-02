import { z } from "zod";
import { db } from "@/lib/db";
import { audit, badRequest, route } from "@/lib/api";
import { generatePassword, hashPassword } from "@/server/admin";

export const dynamic = "force-dynamic";

export const GET = route({ auth: "admin" }, async () => {
  const rows = await db.user.findMany({ where: { role: "ADMIN" }, orderBy: { createdAt: "asc" }, select: { id: true, name: true, email: true, active: true, createdAt: true, lastLoginAt: true } });
  return { items: rows };
});

const schema = z.object({ email: z.string().trim().toLowerCase().email("Enter a valid email."), name: z.string().trim().min(2, "Enter the name.").max(80) });
/** Creates an admin with a one-time generated password, returned once so it can be shared. */
export const POST = route<z.infer<typeof schema>>({ auth: "admin", body: schema }, async ({ user, body }) => {
  if (await db.user.findUnique({ where: { email: body.email } })) throw badRequest("That email already has an account. Promote it from the Customers page instead.", { email: "That email already has an account." });
  const password = generatePassword();
  const u = await db.user.create({ data: { email: body.email, name: body.name, role: "ADMIN", passwordHash: await hashPassword(password) } });
  await audit(user, "admin.create", "User", u.id, u.email);
  return { id: u.id, email: u.email, password };
});
