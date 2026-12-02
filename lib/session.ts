import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "ls_session";
export const SESSION_SECONDS = 30 * 24 * 60 * 60;   // shoppers stay signed in for 30 days

export type SessionUser = { uid: string; name: string; email: string; role: "CUSTOMER" | "ADMIN" };
const key = () => new TextEncoder().encode(process.env.AUTH_SECRET || "dev-only-secret-change-me");

export const signSession = (u: SessionUser) => new SignJWT({ ...u }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime(`${SESSION_SECONDS}s`).sign(key());
export async function verifySession(token: string | undefined): Promise<SessionUser | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    const p = payload as unknown as SessionUser;
    return { uid: p.uid, name: p.name, email: p.email, role: p.role };
  } catch {
    return null;
  }
}
export const cookieOptions = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge: SESSION_SECONDS };
export async function getSession(): Promise<SessionUser | null> {
  return verifySession((await cookies()).get(SESSION_COOKIE)?.value);
}
