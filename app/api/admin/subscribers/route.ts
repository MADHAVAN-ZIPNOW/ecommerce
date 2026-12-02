import { db } from "@/lib/db";
import { route } from "@/lib/api";

export const dynamic = "force-dynamic";
export const GET = route({ auth: "admin" }, async () => ({ items: (await db.subscriber.findMany({ orderBy: { createdAt: "desc" }, take: 5000 })).map((s) => ({ id: s.email, email: s.email, createdAt: s.createdAt })) }));
