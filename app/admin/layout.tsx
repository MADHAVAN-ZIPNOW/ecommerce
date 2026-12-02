import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { db } from "@/lib/db";
import { UserProvider } from "@/components/providers";
import { AdminShell } from "@/features/admin/shell";

export const metadata: Metadata = { title: "Admin console", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getSession();
  const now = user ? await db.user.findUnique({ where: { id: user.uid }, select: { role: true, active: true } }) : null;   // the database decides, not the cookie
  if (!user || !now || !now.active || now.role !== "ADMIN") redirect("/login?next=/admin");
  const s = await getSettings();
  return (
    <UserProvider user={user}>
      <AdminShell storeName={s["store.name"] ?? "Store"} logo={s["store.logoAsset"] || null}>{children}</AdminShell>
    </UserProvider>
  );
}
