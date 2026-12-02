import { NextResponse } from "next/server";
import { z } from "zod";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { sendMail } from "@/lib/mail";

const key = () => new TextEncoder().encode(process.env.AUTH_SECRET || "dev-only-secret-change-me");

/** Step 1 (email): sends a reset link; the answer is always the same so nobody can learn which emails have accounts. Step 2 (token + password): sets the new password. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  if (body.token) {
    const p = z.object({ token: z.string(), password: z.string().min(8, "Use at least 8 characters.").regex(/[A-Za-z]/, "Add a letter.").regex(/[0-9]/, "Add a number.") }).safeParse(body);
    if (!p.success) return NextResponse.json({ error: p.error.issues[0]?.message ?? "Check the password." }, { status: 400 });
    try {
      const { payload } = await jwtVerify(p.data.token, key());
      if (payload.purpose !== "reset" || typeof payload.sub !== "string") throw new Error("bad");
      await db.user.update({ where: { id: payload.sub }, data: { passwordHash: await bcrypt.hash(p.data.password, 10) } });
      return NextResponse.json({ ok: true });
    } catch {
      return NextResponse.json({ error: "This reset link has expired. Ask for a new one." }, { status: 400 });
    }
  }
  const email = z.string().email().safeParse(body.email);
  if (email.success) {
    const user = await db.user.findUnique({ where: { email: email.data.toLowerCase() } });
    if (user) {
      const token = await new SignJWT({ purpose: "reset" }).setProtectedHeader({ alg: "HS256" }).setSubject(user.id).setExpirationTime("30m").sign(key());
      const link = `${process.env.APP_URL ?? ""}/reset-password?token=${token}`;
      const sent = await sendMail({ to: user.email, subject: "Reset your password", html: `<p>Hi ${user.name.split(" ")[0]},</p><p>Use this link to choose a new password. It works for 30 minutes.</p><p><a href="${link}">Choose a new password</a></p><p>If you did not ask for this, you can ignore this email.</p>` });
      if (!sent) console.log(`[email not configured] password reset link for ${user.email}: ${link}`);
    }
  }
  return NextResponse.json({ ok: true });
}
