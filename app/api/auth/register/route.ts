import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import { cookieOptions, SESSION_COOKIE, signSession } from "@/lib/session";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(80),
  email: z.string().trim().email("Enter a valid email."),
  phone: z.string().trim().regex(/^[+0-9 ()-]{7,20}$/, "Enter a valid phone number.").optional().or(z.literal("")),
  password: z.string().min(8, "Use at least 8 characters.").regex(/[A-Za-z]/, "Add a letter.").regex(/[0-9]/, "Add a number."),
});

/** Creates a shopper account (never an admin) and signs them in. */
export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const i of parsed.error.issues) fields[i.path.join(".")] = i.message;
    return NextResponse.json({ error: "Please check the highlighted fields.", fields }, { status: 400 });
  }
  const email = parsed.data.email.toLowerCase();
  if (await db.user.findUnique({ where: { email } })) return NextResponse.json({ error: "An account with this email already exists. Try signing in.", fields: { email: "Already registered." } }, { status: 409 });
  const user = await db.user.create({ data: { email, name: parsed.data.name, phone: parsed.data.phone ?? "", passwordHash: await bcrypt.hash(parsed.data.password, 10) } });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, await signSession({ uid: user.id, name: user.name, email: user.email, role: user.role }), cookieOptions);
  return res;
}
