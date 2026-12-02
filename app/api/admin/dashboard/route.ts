import { route } from "@/lib/api";
import { dashboardData } from "@/server/admin";

export const dynamic = "force-dynamic";
export const GET = route({ auth: "admin" }, async () => dashboardData());
