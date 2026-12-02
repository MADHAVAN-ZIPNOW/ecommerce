import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { route } from "@/lib/api";

export const dynamic = "force-dynamic";

export const GET = route({ auth: "admin" }, async ({ query }) => {
  const page = Math.max(1, Number(query.get("page")) || 1);
  const size = 25;
  const where: Prisma.AuditLogWhereInput = {};
  const entity = query.get("entity"), action = query.get("action"), q = query.get("q"), from = query.get("from"), to = query.get("to");
  if (entity) where.entity = entity;
  if (action) where.action = { startsWith: action };
  if (q) where.OR = [{ detail: { contains: q, mode: "insensitive" } }, { entityId: { contains: q } }, { actor: { email: { contains: q, mode: "insensitive" } } }];
  if (from || to) where.createdAt = { gte: from ? new Date(from) : undefined, lte: to ? new Date(to + "T23:59:59") : undefined };
  const [total, rows, entities] = await Promise.all([
    db.auditLog.count({ where }),
    db.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * size, take: size, include: { actor: { select: { name: true, email: true } } } }),
    db.auditLog.findMany({ distinct: ["entity"], select: { entity: true } }),
  ]);
  return { total, page, size, entities: entities.map((e) => e.entity).sort(), items: rows.map((r) => ({ id: r.id, action: r.action, entity: r.entity, entityId: r.entityId, detail: r.detail, createdAt: r.createdAt, actor: r.actor?.name ?? "System", actorEmail: r.actor?.email ?? "" })) };
});
