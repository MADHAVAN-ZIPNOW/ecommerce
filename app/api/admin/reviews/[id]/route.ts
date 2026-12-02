import { z } from "zod";
import { db } from "@/lib/db";
import { audit, notFound, route } from "@/lib/api";

type P = { id: string };
const schema = z.object({ approved: z.boolean() });
export const PATCH = route<z.infer<typeof schema>, P>({ auth: "admin", body: schema }, async ({ user, body, params }) => {
  if (!(await db.review.findUnique({ where: { id: params.id } }))) throw notFound("Review not found.");
  await db.review.update({ where: { id: params.id }, data: { approved: body.approved } });
  await audit(user, body.approved ? "review.approve" : "review.hide", "Review", params.id);
  return { ok: true };
});
export const DELETE = route<unknown, P>({ auth: "admin" }, async ({ user, params }) => {
  if (!(await db.review.findUnique({ where: { id: params.id } }))) throw notFound("Review not found.");
  await db.review.delete({ where: { id: params.id } });
  await audit(user, "review.delete", "Review", params.id);
  return { ok: true };
});
