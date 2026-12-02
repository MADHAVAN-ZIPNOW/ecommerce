import { db } from "@/lib/db";
import { route } from "@/lib/api";

export const dynamic = "force-dynamic";

export const GET = route({ auth: "admin" }, async () => {
  const users = await db.user.findMany({ orderBy: { createdAt: "desc" }, select: { id: true, name: true, email: true, phone: true, role: true, active: true, createdAt: true, lastLoginAt: true, _count: { select: { orders: true } } } });
  const spent = await db.order.groupBy({ by: ["userId"], where: { userId: { not: null }, status: { notIn: ["CANCELLED", "RETURNED"] } }, _sum: { total: true } });
  const map = new Map(spent.map((s) => [s.userId, s._sum.total ?? 0]));
  return { items: users.map((u) => ({ id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role, active: u.active, createdAt: u.createdAt, lastLoginAt: u.lastLoginAt, orders: u._count.orders, spent: map.get(u.id) ?? 0 })) };
});
