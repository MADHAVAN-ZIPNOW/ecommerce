import { NextResponse, type NextRequest } from "next/server";
import sharp from "sharp";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";

const OK = ["image/webp", "image/jpeg", "image/png"];

/** Admin uploads a picture (product, banner, logo). It is checked, resized (max 1600 px) and stored as WebP in the database. */
export async function POST(req: NextRequest) {
  const user = await getSession();
  if (!user || user.role !== "ADMIN") return NextResponse.json({ error: "Only the store admin can upload pictures." }, { status: 403 });
  const type = (req.headers.get("content-type") ?? "").split(";")[0]!.trim();
  if (!OK.includes(type)) return NextResponse.json({ error: "Use a JPG, PNG or WebP picture." }, { status: 400 });
  const raw = Buffer.from(await req.arrayBuffer());
  if (raw.length > 6 * 1024 * 1024) return NextResponse.json({ error: "That picture is too big (6 MB at most)." }, { status: 413 });
  try {
    const data = await sharp(raw).rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).webp({ quality: 88 }).toBuffer();
    const a = await db.asset.create({ data: { mime: "image/webp", data, bytes: data.length } });
    return NextResponse.json({ id: a.id });
  } catch {
    return NextResponse.json({ error: "That file could not be read as a picture." }, { status: 400 });
  }
}
