import { z } from "zod";
import { route } from "@/lib/api";
import { db } from "@/lib/db";

export const POST = route({ auth: "none", body: z.object({ email: z.string().trim().email("Enter a valid email address.") }) }, async ({ body }) => {
  await db.subscriber.upsert({ where: { email: body.email.toLowerCase() }, update: {}, create: { email: body.email.toLowerCase() } });
  return { ok: true };
});
