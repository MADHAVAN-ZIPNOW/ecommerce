import { getSession } from "@/lib/session";
import { AccountNav } from "@/features/account/account-nav";

export const dynamic = "force-dynamic";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await getSession();
  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">My account</h1>
      {user && <p className="mt-1 text-sm text-muted">Hello, {user.name}. {user.email}</p>}
      <AccountNav />
      {children}
    </div>
  );
}
