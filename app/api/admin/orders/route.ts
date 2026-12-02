import { db } from "@/lib/db";
import { route } from "@/lib/api";

export const dynamic = "force-dynamic";

export const GET = route({ auth: "admin" }, async () => {
  const rows = await db.order.findMany({ orderBy: { createdAt: "desc" }, take: 2000, include: { _count: { select: { items: true } } } });
  return {
    items: rows.map((o) => ({
      id: o.id, number: o.number, email: o.email, phone: o.phone, status: o.status, paymentMethod: o.paymentMethod, paymentStatus: o.paymentStatus,
      total: o.total, createdAt: o.createdAt, itemCount: o._count.items, name: (o.address as { name?: string } | null)?.name ?? "",
    })),
  };
});
