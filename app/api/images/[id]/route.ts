import { NextResponse } from "next/server";
import { db } from "@/lib/db";

/** Serves a stored picture. Pictures never change once saved, so browsers and phones may keep them for a year. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const a = await db.asset.findUnique({ where: { id: id.replace(/\.\w+$/, "") } });
  if (!a) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(new Uint8Array(a.data), { headers: { "Content-Type": a.mime, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" } });
}
