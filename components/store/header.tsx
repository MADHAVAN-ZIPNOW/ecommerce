"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Crown, Heart, Home, LayoutGrid, LogOut, Menu, Package, Search, ShieldCheck, ShoppingBag, User as UserIcon, X } from "lucide-react";
import { useShop, useUser } from "@/components/providers";
import { api } from "@/lib/client";
import { cn } from "@/lib/utils";

export type HeaderProps = { name: string; logo: string; announcement: string; categories: { name: string; slug: string }[] };

function Logo({ name, logo, className }: { name: string; logo: string; className?: string }) {
  return (
    <Link href="/" className={cn("flex items-center gap-2 font-semibold tracking-tight", className)} aria-label={`${name} home`}>
      {logo ? <img src={`/api/images/${logo}`} alt="" className="h-8 w-8 rounded-md object-cover" /> : <Crown className="h-6 w-6 text-primary" aria-hidden />}
      <span className="text-lg">{name}</span>
    </Link>
  );
}

function AccountMenu() {
  const user = useUser();
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const f = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", f);
    return () => document.removeEventListener("mousedown", f);
  }, []);
  if (!user) return <Link href="/login" aria-label="Sign in" className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-on-dark/10"><UserIcon className="h-5 w-5" /></Link>;
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)} aria-label="Account menu" aria-expanded={open} className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/15 text-sm font-bold text-primary hover:bg-primary/25">{user.name.slice(0, 1).toUpperCase()}</button>
      {open && (
        <div className="pop absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-line bg-bg text-ink shadow-2xl">
          <div className="border-b border-line px-4 py-3"><p className="truncate text-sm font-semibold">{user.name}</p><p className="truncate text-xs text-muted">{user.email}</p></div>
          <Link href="/account/orders" onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-soft"><Package className="h-4 w-4" />My orders &amp; tracking</Link>
          <Link href="/account" onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-soft"><UserIcon className="h-4 w-4" />My account</Link>
          <Link href="/wishlist" onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-soft"><Heart className="h-4 w-4" />Wishlist</Link>
          {user.role === "ADMIN" && <Link href="/admin" onClick={() => setOpen(false)} className="flex items-center gap-2 border-t border-line px-4 py-2.5 text-sm font-medium text-brand-strong hover:bg-soft"><ShieldCheck className="h-4 w-4" />Admin console</Link>}
          <button onClick={async () => { await api.post("/api/auth/logout"); setOpen(false); router.push("/"); router.refresh(); }} className="flex w-full items-center gap-2 border-t border-line px-4 py-2.5 text-sm text-bad hover:bg-soft"><LogOut className="h-4 w-4" />Sign out</button>
        </div>
      )}
    </div>
  );
}

export function Header({ name, logo, announcement, categories }: HeaderProps) {
  const { count, wishlist } = useShop();
  const router = useRouter();
  const path = usePathname();
  const [q, setQ] = React.useState("");
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [menu, setMenu] = React.useState(false);
  React.useEffect(() => { setMenu(false); setSearchOpen(false); }, [path]);
  const submit = (e: React.FormEvent) => { e.preventDefault(); if (q.trim()) router.push(`/shop?q=${encodeURIComponent(q.trim())}`); };
  const links = [{ href: "/", label: "Home" }, { href: "/shop", label: "Shop" }, { href: "/categories", label: "Categories" }, { href: "/offers", label: "Offers" }, { href: "/about", label: "About Us" }, { href: "/contact", label: "Contact" }, { href: "/track", label: "Track Order" }];
  const active = (h: string) => (h === "/" ? path === "/" : path === h || path.startsWith(h + "/"));
  const badge = (n: number) => n > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-on-primary">{n > 99 ? "99+" : n}</span>;

  return (
    <>
      <header className="sticky top-0 z-40 bg-dark text-on-dark shadow-md">
        {announcement && <div className="bg-dark text-center text-xs font-medium tracking-wide text-primary"><p className="border-b border-on-dark/10 py-1.5">{announcement}</p></div>}
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
          <button onClick={() => setMenu(true)} aria-label="Open menu" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-on-dark/10 md:hidden"><Menu className="h-5 w-5" /></button>
          <Logo name={name} logo={logo} className="shrink-0" />
          <form onSubmit={submit} role="search" className="relative mx-4 hidden max-w-xl flex-1 md:block">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search for products…" aria-label="Search products"
              className="h-10 w-full rounded-lg border border-on-dark/20 bg-on-dark/5 pl-4 pr-11 text-sm text-on-dark placeholder:text-on-dark/50 focus:border-primary focus:outline-none" />
            <button aria-label="Search" className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-primary hover:bg-on-dark/10"><Search className="h-4 w-4" /></button>
          </form>
          <div className="ml-auto flex items-center gap-1">
            <button onClick={() => setSearchOpen(!searchOpen)} aria-label="Search" className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-on-dark/10 md:hidden"><Search className="h-5 w-5" /></button>
            <AccountMenu />
            <Link href="/wishlist" aria-label={`Wishlist, ${wishlist.length} saved`} className="relative flex h-10 w-10 items-center justify-center rounded-full hover:bg-on-dark/10"><Heart className="h-5 w-5" />{badge(wishlist.length)}</Link>
            <Link href="/cart" aria-label={`Cart, ${count} items`} className="relative flex h-10 w-10 items-center justify-center rounded-full hover:bg-on-dark/10"><ShoppingBag className="h-5 w-5" />{badge(count)}</Link>
          </div>
        </div>
        {searchOpen && (
          <form onSubmit={submit} role="search" className="px-4 pb-3 md:hidden">
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search for products…" aria-label="Search products" className="h-10 w-full rounded-lg border border-on-dark/20 bg-on-dark/5 px-4 text-sm text-on-dark placeholder:text-on-dark/50 focus:border-primary focus:outline-none" />
          </form>
        )}
        <nav aria-label="Main" className="hidden border-t border-on-dark/10 md:block">
          <ul className="mx-auto flex h-11 max-w-7xl items-center gap-8 px-6 text-sm">
            {links.map((l) => <li key={l.href}><Link href={l.href} aria-current={active(l.href) ? "page" : undefined} className={cn("relative py-3 font-medium transition-colors hover:text-primary", active(l.href) ? "text-primary" : "text-on-dark/85")}>{l.label}{active(l.href) && <span className="absolute inset-x-0 -bottom-px h-0.5 rounded bg-primary" />}</Link></li>)}
          </ul>
        </nav>
      </header>

      {menu && (
        <div className="fixed inset-0 z-50 md:hidden" onMouseDown={(e) => e.target === e.currentTarget && setMenu(false)}>
          <div className="absolute inset-0 bg-black/60" />
          <aside className="slide-in absolute left-0 top-0 h-full w-72 bg-dark p-5 text-on-dark" style={{ animationName: "none" }}>
            <div className="mb-6 flex items-center justify-between"><Logo name={name} logo={logo} /><button onClick={() => setMenu(false)} aria-label="Close menu" className="rounded-md p-1"><X className="h-5 w-5" /></button></div>
            <ul className="space-y-1">{links.map((l) => <li key={l.href}><Link href={l.href} className={cn("block rounded-lg px-3 py-2.5 text-sm font-medium", active(l.href) ? "bg-primary/15 text-primary" : "hover:bg-on-dark/10")}>{l.label}</Link></li>)}</ul>
            {categories.length > 0 && <><p className="mb-2 mt-6 px-3 text-[11px] font-semibold uppercase tracking-wider text-on-dark/50">Categories</p>
              <ul className="space-y-0.5">{categories.map((c) => <li key={c.slug}><Link href={`/shop?category=${c.slug}`} className="block rounded-lg px-3 py-2 text-sm text-on-dark/85 hover:bg-on-dark/10">{c.name}</Link></li>)}</ul></>}
          </aside>
        </div>
      )}

      {/* the phone's bottom tab bar (the mobile app look): Home, Shop, Wishlist, Cart */}
      <nav aria-label="Tabs" className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-on-dark/10 bg-dark text-on-dark md:hidden">
        <ul className="grid h-16 grid-cols-4">
          {[{ href: "/", label: "Home", icon: Home, n: 0 }, { href: "/shop", label: "Shop", icon: LayoutGrid, n: 0 }, { href: "/wishlist", label: "Wishlist", icon: Heart, n: wishlist.length }, { href: "/cart", label: "Cart", icon: ShoppingBag, n: count }].map((t) => (
            <li key={t.href}><Link href={t.href} aria-current={active(t.href) ? "page" : undefined} className={cn("relative flex h-full flex-col items-center justify-center gap-1 text-[11px] font-medium", active(t.href) ? "text-primary" : "text-on-dark/70")}>
              <span className="relative"><t.icon className="h-5 w-5" />{badge(t.n)}</span>{t.label}
            </Link></li>
          ))}
        </ul>
      </nav>
    </>
  );
}
