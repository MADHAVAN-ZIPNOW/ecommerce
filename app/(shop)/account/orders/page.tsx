import type { Metadata } from "next";
import { OrdersView } from "@/features/account/account-views";

export const metadata: Metadata = { title: "My orders" };
export default function OrdersPage() { return <OrdersView />; }
