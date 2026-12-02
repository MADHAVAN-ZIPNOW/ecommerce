import { getSession } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { listCategories } from "@/server/catalog";
import { UserProvider } from "@/components/providers";
import { Header } from "@/components/store/header";
import { Footer } from "@/components/store/footer";
import { InstallApp } from "@/components/store/install-app";

/** Every storefront page: announcement bar, header, the page, footer, and (on phones) the bottom tab bar. */
export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [s, user, categories] = await Promise.all([getSettings(), getSession(), listCategories()]);
  return (
    <UserProvider user={user}>
      <Header name={s["store.name"]!} logo={s["store.logoAsset"] ?? ""} announcement={s["store.announcement"] ?? ""} categories={categories.map((c) => ({ name: c.name, slug: c.slug }))} />
      <main id="main" className="min-h-[60vh] pb-20 md:pb-0">{children}</main>
      <div className="pb-16 md:pb-0"><Footer s={s} /></div>
      <InstallApp />
    </UserProvider>
  );
}
