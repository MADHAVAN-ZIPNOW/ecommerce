import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

/** The full order page lives at /order/<number>; this just checks the order is the signed-in shopper's own and sends them there. */
export default async function AccountOrderPage({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const user = await getSession();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/account/orders/${number}`)}`);
  const o = await db.order.findFirst({ where: { number: number.toUpperCase(), userId: user.uid }, select: { number: true } });
  if (!o) notFound();
  redirect(`/order/${o.number}`);
}
