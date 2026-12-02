import { getSession } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { listCategories } from "@/server/catalog";
import { UserProvider } from "@/components/providers";
import { Header } from "@/components/store/header";
import { Footer } from "@/components/store/footer";
import { InstallApp } from "@/components/store/install-app";
import { Paged } from "@/components/layout/paged";

/** Every storefront page: announcement bar, header, the page, footer, and (on phones) the bottom tab bar. */
export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [s, user, categories] = await Promise.all([getSettings(), getSession(), listCategories()]);
  return (
    <UserProvider user={user}>
      <div className="flex h-dvh flex-col overflow-hidden">
        <Header name={s["store.name"]!} logo={s["store.logoAsset"] ?? ""} announcement={s["store.announcement"] ?? ""} categories={categories.map((c) => ({ name: c.name, slug: c.slug }))} />
        <Paged>
          <div id="main">{children}</div>
          <div className="page bg-dark text-on-dark"><Footer s={s} /></div>
        </Paged>
        <div className="h-16 shrink-0 md:hidden" aria-hidden />   {/* room for the phone's bottom tab bar */}
      </div>
      <InstallApp />
    </UserProvider>
  );
}
