import { z } from "zod";
import { cookies } from "next/headers";
import { route, notFound } from "@/lib/api";
import { db } from "@/lib/db";
import { cookieOptions, SESSION_COOKIE, signSession } from "@/lib/session";
import { PHONE_RE } from "@/features/checkout/schema";

const pick = { id: true, email: true, name: true, phone: true, createdAt: true, role: true } as const;

export const GET = route({ auth: "user" }, async ({ user }) => {
  const u = await db.user.findUnique({ where: { id: user!.uid }, select: pick });
  if (!u) throw notFound();
  return u;
});

export const PATCH = route({ auth: "user", body: z.object({ name: z.string().trim().min(2, "Enter your name.").max(80), phone: z.string().trim().refine((v) => v === "" || PHONE_RE.test(v), "Enter a valid 10-digit mobile number.") }) }, async ({ user, body }) => {
  const u = await db.user.update({ where: { id: user!.uid }, data: body, select: pick });
  (await cookies()).set(SESSION_COOKIE, await signSession({ uid: u.id, name: u.name, email: u.email, role: u.role }), cookieOptions);   // keep the header name fresh
  return u;
});
