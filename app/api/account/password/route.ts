import { z } from "zod";
import bcrypt from "bcryptjs";
import { route, badRequest } from "@/lib/api";
import { db } from "@/lib/db";

export const POST = route({
  auth: "user",
  body: z.object({
    current: z.string().min(1, "Enter your current password."),
    next: z.string().min(8, "Use at least 8 characters.").regex(/[A-Za-z]/, "Add a letter.").regex(/[0-9]/, "Add a number."),
  }),
}, async ({ user, body }) => {
  const u = await db.user.findUnique({ where: { id: user!.uid } });
  if (!u || !(await bcrypt.compare(body.current, u.passwordHash))) throw badRequest("Your current password is not correct.", { current: "Not correct." });
  await db.user.update({ where: { id: u.id }, data: { passwordHash: await bcrypt.hash(body.next, 10) } });
  return { ok: true };
});
