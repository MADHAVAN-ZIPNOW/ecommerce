import { NextResponse, type NextRequest } from "next/server";
import { ZodError, type ZodType } from "zod";
import { getSession, type SessionUser } from "./session";
import { db } from "./db";

export class HttpError extends Error {
  constructor(public status: number, message: string, public fields?: Record<string, string>) {
    super(message);
  }
}
export const badRequest = (m: string, fields?: Record<string, string>) => new HttpError(400, m, fields);
export const notFound = (m = "Not found.") => new HttpError(404, m);
export const forbidden = (m = "You do not have access to this.") => new HttpError(403, m);

type Opts<B> = { auth?: "user" | "admin" | "none"; body?: ZodType<B> };
type Ctx<P, B> = { user: SessionUser | null; req: NextRequest; params: P; body: B; query: URLSearchParams };

/** One wrapper for every API route: checks who is calling (nobody, a shopper, or an admin), validates the body with zod, and returns clean errors. */
export function route<B = unknown, P = Record<string, string>>(opts: Opts<B>, fn: (c: Ctx<P, B>) => Promise<unknown>) {
  return async (req: NextRequest, ctx: { params: Promise<P> }) => {
    try {
      let user = await getSession();
      if (user && (opts.auth === "admin" || opts.auth === "user")) {
        // the signed cookie says who someone WAS when they signed in; the database says who they are now (a demoted or deactivated person loses access at once)
        const now = await db.user.findUnique({ where: { id: user.uid }, select: { role: true, active: true, name: true, email: true } });
        if (!now || !now.active) throw new HttpError(401, "Please sign in again.");
        user = { uid: user.uid, name: now.name, email: now.email, role: now.role };
      }
      if (opts.auth === "admin") {
        if (!user) throw new HttpError(401, "Please sign in.");
        if (user.role !== "ADMIN") throw forbidden();
      } else if (opts.auth === "user" && !user) throw new HttpError(401, "Please sign in.");
      let body: unknown;
      if (opts.body) body = opts.body.parse(await req.json().catch(() => ({})));
      const out = await fn({ user, req, params: await ctx.params, body: body as B, query: req.nextUrl.searchParams });
      return out instanceof Response ? out : NextResponse.json(out ?? { ok: true });
    } catch (e) {
      if (e instanceof HttpError) return NextResponse.json({ error: e.message, fields: e.fields }, { status: e.status });
      if (e instanceof ZodError) {
        const fields: Record<string, string> = {};
        for (const i of e.issues) fields[i.path.join(".") || "_"] = i.message;
        return NextResponse.json({ error: "Please check the highlighted fields.", fields }, { status: 400 });
      }
      console.error("API error", e);
      return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
    }
  };
}

export async function audit(user: SessionUser | null, action: string, entity: string, entityId = "", detail = "") {
  await db.auditLog.create({ data: { actorId: user?.uid ?? null, action, entity, entityId, detail: detail.slice(0, 500) } }).catch(() => undefined);
}
