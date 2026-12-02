"use client";
import { Paged } from "@/components/layout/paged";
import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BarChart3, Boxes, Tags, ShoppingBag, Users, ShieldCheck, TicketPercent, Image as ImageIcon, Palette, Settings, Star, Mail, ScrollText, Menu, X, ExternalLink, LogOut } from "lucide-react";
import { useUser } from "@/components/providers";
import { Avatar } from "@/components/ui";
import { cn } from "@/lib/utils";
import { Img } from "./kit";

const NAV = [
  { group: "Overview", items: [{ href: "/admin", label: "Dashboard", icon: BarChart3 }] },
  { group: "Catalogue", items: [{ href: "/admin/products", label: "Products", icon: Boxes }, { href: "/admin/categories", label: "Categories", icon: Tags }, { href: "/admin/reviews", label: "Reviews", icon: Star }] },
  { group: "Sales", items: [{ href: "/admin/orders", label: "Orders", icon: ShoppingBag }, { href: "/admin/customers", label: "Customers", icon: Users }, { href: "/admin/coupons", label: "Coupons", icon: TicketPercent }, { href: "/admin/subscribers", label: "Subscribers", icon: Mail }] },
  { group: "Store", items: [{ href: "/admin/banners", label: "Banners", icon: ImageIcon }, { href: "/admin/appearance", label: "Appearance", icon: Palette }, { href: "/admin/settings", label: "Settings", icon: Settings }] },
  { group: "Admin", items: [{ href: "/admin/team", label: "Admins", icon: ShieldCheck }, { href: "/admin/audit", label: "Audit log", icon: ScrollText }] },
];

export function AdminShell({ storeName, logo, children }: { storeName: string; logo: string | null; children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const user = useUser();
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => setOpen(false), [path]);
  const active = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));
  const signOut = async () => { await fetch("/api/auth/logout", { method: "POST" }); router.replace("/login"); router.refresh(); };

  const sidebar = (
    <nav aria-label="Admin" className="flex h-full flex-col bg-dark text-on-dark">
      <div className="flex h-16 shrink-0 items-center gap-2.5 border-b border-white/10 px-5">
        {logo ? <Img id={logo} alt={storeName} className="h-8 w-8 rounded-lg" /> : <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-sm font-bold text-on-primary">{storeName.charAt(0)}</span>}
        <div className="min-w-0 leading-tight"><p className="truncate text-sm font-semibold">{storeName}</p><p className="text-[11px] opacity-60">Admin console</p></div>
      </div>
      <div className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {NAV.map((g) => (
          <div key={g.group}>
            <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-widest opacity-50">{g.group}</p>
            <ul className="space-y-0.5">
              {g.items.map((i) => (
                <li key={i.href}>
                  <Link href={i.href} aria-current={active(i.href) ? "page" : undefined}
                    className={cn("flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors", active(i.href) ? "bg-primary font-semibold text-on-primary" : "opacity-80 hover:bg-white/10 hover:opacity-100")}>
                    <i.icon className="h-[18px] w-[18px]" aria-hidden />{i.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  );

  return (
    <div className="h-dvh overflow-hidden bg-soft print:h-auto print:overflow-visible print:bg-white">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block print:hidden">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden print:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85vw] shadow-2xl">
            {sidebar}
            <button aria-label="Close menu" onClick={() => setOpen(false)} className="absolute right-3 top-4 rounded-md p-1 text-on-dark hover:bg-white/10"><X className="h-5 w-5" /></button>
          </div>
        </div>
      )}
      <div className="flex h-full flex-col lg:pl-64 print:block print:pl-0">
        <header className="z-20 flex h-16 shrink-0 items-center gap-3 border-b border-line bg-bg/90 px-4 backdrop-blur sm:px-6 print:hidden">
          <button className="rounded-lg p-2 hover:bg-soft lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}><Menu className="h-5 w-5" /></button>
          <p className="truncate text-sm font-semibold">{storeName}</p>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/" target="_blank" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-sm hover:bg-soft"><ExternalLink className="h-4 w-4" aria-hidden /><span className="hidden sm:inline">View store</span><span className="sm:hidden sr-only">View store</span></Link>
            <span className="hidden items-center gap-2 sm:flex"><Avatar name={user?.name ?? "Admin"} size={32} /><span className="text-sm">{user?.name}</span></span>
            <button onClick={signOut} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm text-muted hover:bg-soft hover:text-ink"><LogOut className="h-4 w-4" aria-hidden /><span className="hidden sm:inline">Sign out</span><span className="sr-only sm:hidden">Sign out</span></button>
          </div>
        </header>
        <Paged><main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 print:max-w-none print:p-0">{children}</main></Paged>
      </div>
    </div>
  );
}
