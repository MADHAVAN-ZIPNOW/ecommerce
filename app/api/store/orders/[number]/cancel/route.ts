import { route, notFound } from "@/lib/api";
import { cancelOrder, getAccessibleOrder } from "@/server/orders";

export const POST = route<unknown, { number: string }>({ auth: "none" }, async ({ user, params }) => {
  const o = await getAccessibleOrder(params.number, user);
  if (!o) throw notFound("Order not found.");
  await cancelOrder(o.id);
  return { ok: true };
});
