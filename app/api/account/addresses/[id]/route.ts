import { z } from "zod";
import { route, notFound } from "@/lib/api";
import { db } from "@/lib/db";
import { addressBody } from "@/features/account/schema";

export const PATCH = route<z.infer<typeof addressBody>, { id: string }>({ auth: "user", body: addressBody }, async ({ user, body, params }) => {
  const a = await db.address.findFirst({ where: { id: params.id, userId: user!.uid } });
  if (!a) throw notFound("Address not found.");
  return db.$transaction(async (tx) => {
    if (body.isDefault) await tx.address.updateMany({ where: { userId: user!.uid }, data: { isDefault: false } });
    return tx.address.update({ where: { id: a.id }, data: { ...body, isDefault: body.isDefault || a.isDefault } });
  });
});

export const DELETE = route<unknown, { id: string }>({ auth: "user" }, async ({ user, params }) => {
  const a = await db.address.findFirst({ where: { id: params.id, userId: user!.uid } });
  if (!a) throw notFound("Address not found.");
  await db.address.delete({ where: { id: a.id } });
  if (a.isDefault) {                                       // hand the default to the newest remaining address
    const next = await db.address.findFirst({ where: { userId: user!.uid }, orderBy: { id: "desc" } });
    if (next) await db.address.update({ where: { id: next.id }, data: { isDefault: true } });
  }
  return { ok: true };
});
