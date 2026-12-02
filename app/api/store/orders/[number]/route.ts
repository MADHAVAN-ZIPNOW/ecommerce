import { route, notFound } from "@/lib/api";
import { getAccessibleOrder, toView } from "@/server/orders";

export const GET = route<unknown, { number: string }>({ auth: "none" }, async ({ user, params }) => {
  const o = await getAccessibleOrder(params.number, user);
  if (!o) throw notFound("Order not found.");
  return toView(o);
});
