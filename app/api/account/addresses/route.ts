import { route, badRequest } from "@/lib/api";
import { db } from "@/lib/db";
import { addressBody } from "@/features/account/schema";

export const GET = route({ auth: "user" }, async ({ user }) => ({ addresses: await db.address.findMany({ where: { userId: user!.uid }, orderBy: [{ isDefault: "desc" }, { id: "desc" }] }) }));

export const POST = route({ auth: "user", body: addressBody }, async ({ user, body }) => {
  const count = await db.address.count({ where: { userId: user!.uid } });
  if (count >= 20) throw badRequest("You can save up to 20 addresses.");
  return db.$transaction(async (tx) => {
    const makeDefault = body.isDefault || count === 0;
    if (makeDefault) await tx.address.updateMany({ where: { userId: user!.uid }, data: { isDefault: false } });
    return tx.address.create({ data: { ...body, isDefault: makeDefault, userId: user!.uid } });
  });
});
