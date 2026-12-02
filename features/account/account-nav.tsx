"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const LINKS = [["/account", "Overview"], ["/account/orders", "Orders"], ["/account/addresses", "Addresses"]] as const;

export function AccountNav() {
  const path = usePathname();
  return (
    <nav aria-label="Account" className="no-scrollbar -mx-4 mb-6 mt-5 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      {LINKS.map(([href, label]) => {
        const on = href === "/account" ? path === href : path.startsWith(href);
        return <Link key={href} href={href} aria-current={on ? "page" : undefined} className={cn("whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium", on ? "border-transparent bg-dark text-on-dark" : "border-line hover:bg-soft")}>{label}</Link>;
      })}
    </nav>
  );
}
