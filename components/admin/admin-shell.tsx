"use client";

import type { ReactNode, FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  ChevronDown,
  Home,
  ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  Newspaper,
  Package,
  Search,
  Settings,
  ShoppingBag,
  Tag,
  UserRound,
  Users,
  Wrench,
} from "lucide-react";
import { useState } from "react";

import Image from "@/components/media-image";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  {
    label: "Homepage",
    icon: Home,
    children: [
      { href: "/admin/homepage/sliders", label: "Sliders" },
      { href: "/admin/homepage/sections", label: "Sections" },
      { href: "/admin/homepage/categories", label: "Categories" },
      { href: "/admin/homepage/content", label: "Training, Marcafé & News" },
      { href: "/admin/homepage/limited-offer", label: "Limited Offer" },
      { href: "/admin/homepage/images", label: "Images" },
      { href: "/admin/homepage/packages", label: "Packages" },
      { href: "/admin/homepage/top-sellers", label: "Top Sellers" },
      { href: "/admin/homepage/new-arrival", label: "New Arrival" },
    ],
  },
  {
    label: "Navigation",
    icon: Menu,
    children: [
      { href: "/admin/navigation/brands", label: "Brands Popup" },
      { href: "/admin/navigation/espresso-machines", label: "Espresso Machines Popup" },
      { href: "/admin/navigation/grinders", label: "Grinders Popup" },
      { href: "/admin/navigation/coffee", label: "Coffee Popup" },
      { href: "/admin/navigation/flavours", label: "Flavours Popup" },
    ],
  },
  {
    label: "Products",
    icon: ShoppingBag,
    children: [
      { href: "/admin/products", label: "All Products" },
      { href: "/admin/products/new", label: "Add Product" },
      { href: "/admin/products/categories", label: "Categories" },
      { href: "/admin/products/inventory", label: "Inventory" },
    ],
  },
  { href: "/admin/brands", label: "Brands", icon: Tag },
  { href: "/admin/services", label: "Services", icon: Wrench },
  { href: "/admin/training", label: "Barista Training", icon: BookOpen },
  {
    label: "News & Events",
    icon: Newspaper,
    children: [
      { href: "/admin/news", label: "News" },
      { href: "/admin/events", label: "Events" },
    ],
  },
  { href: "/admin/media", label: "Media Library", icon: ImageIcon },
  { href: "/admin/orders", label: "Orders", icon: Package },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/settings", label: "Settings", icon: Settings },
] as const;

function isActive(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminShell({
  email,
  children,
}: {
  email: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<Record<string, boolean>>({
    Homepage: true,
    Navigation: true,
    Products: true,
    "News & Events": true,
  });

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/admin/login");
    router.refresh();
  }

  function searchAdmin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = search.trim();
    router.push(query ? `/admin?q=${encodeURIComponent(query)}` : "/admin");
  }

  const initials = email
    .split("@")[0]
    .split(/[.\-_ ]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <div className="flex min-h-screen bg-[#fff7f8]">
      <aside className="sticky top-0 flex h-screen w-[68px] shrink-0 flex-col bg-gradient-to-b from-[#65182b] via-[#761a31] to-[#521323] text-[#fff5f6] sm:w-[76px] xl:w-[228px]">
        <div className="border-b border-white/10 px-2 py-3 xl:px-4 xl:py-4">
          <Link
            href="/admin"
            className="block rounded-xl bg-white px-2 py-2 xl:px-3 xl:py-3"
          >
            <Image
              src="/images/logo-prokrate.png"
              alt="Prokrate International Trading Corporation"
              width={457}
              height={124}
              className="mx-auto h-8 w-auto xl:mx-0"
            />
          </Link>
          <p className="mt-3 hidden px-1 text-[10px] tracking-[0.16em] text-[#f0cbd2] uppercase xl:block">
            Admin workspace
          </p>
        </div>

        <nav className="flex-1 overflow-y-auto px-2 py-3 text-xs xl:px-3 xl:py-4 xl:text-sm">
          {nav.map((item) => {
            if ("children" in item) {
              const expanded = open[item.label] ?? false;
              const childActive = item.children.some((child) =>
                isActive(pathname, child.href)
              );
              return (
                <div key={item.label} className="mb-1">
                  <button
                    type="button"
                    aria-label={item.label}
                    aria-expanded={expanded}
                    className={cn(
                      "flex w-full items-center justify-center gap-2 rounded-lg px-2 py-2.5 text-left transition hover:bg-white/10 xl:justify-start xl:px-3",
                      childActive && "bg-white/10"
                    )}
                    onClick={() =>
                      setOpen((value) => ({
                        ...value,
                        [item.label]: !expanded,
                      }))
                    }
                  >
                    <item.icon className="size-4 shrink-0" />
                    <span className="hidden flex-1 xl:block">{item.label}</span>
                    <ChevronDown
                      className={cn(
                        "hidden size-3.5 transition xl:block",
                        expanded && "rotate-180"
                      )}
                    />
                  </button>
                  {expanded ? (
                    <div className="mt-1 hidden space-y-0.5 border-l border-white/15 pl-3 xl:ml-4 xl:block">
                      {item.children.map((child) => (
                        <Link
                          key={child.href}
                          href={child.href}
                          className={cn(
                            "block rounded-md px-2 py-1.5 text-[#e7cbd1] hover:bg-white/10 hover:text-white",
                            isActive(pathname, child.href) &&
                              "bg-[#d0122d] text-white"
                          )}
                        >
                          {child.label}
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-label={item.label}
                className={cn(
                  "mb-1 flex items-center justify-center gap-2 rounded-lg px-2 py-2.5 transition hover:bg-white/10 xl:justify-start xl:px-3",
                  isActive(
                    pathname,
                    item.href,
                    "exact" in item && item.exact
                  ) &&
                    "bg-[#d0122d] text-white shadow-lg shadow-black/10"
                )}
              >
                <item.icon className="size-4 shrink-0" />
                <span className="hidden xl:inline">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-2 xl:px-3 xl:py-4">
          <div className="hidden rounded-xl border border-white/10 bg-white/5 p-3 xl:block">
            <div className="flex items-center gap-2">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#f4c951] text-sm font-bold text-[#5b1826]">
                {initials || <UserRound className="size-4" />}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold">Site Admin</p>
                <p className="truncate text-[10px] text-[#f0cbd2]">
                  Full access
                </p>
              </div>
            </div>
            <p className="mt-2 truncate text-[10px] text-[#f0cbd2]">
              {email}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void signOut()}
            aria-label="Sign out"
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg px-2 py-2 text-xs text-[#f0cbd2] hover:bg-white/10 hover:text-white xl:justify-start xl:px-3 xl:text-sm"
          >
            <LogOut className="size-4" />
            <span className="hidden xl:inline">Sign out</span>
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex h-[62px] items-center justify-between gap-3 border-b border-[#f1dfe2] bg-white/95 px-3 backdrop-blur sm:px-5">
          <form onSubmit={searchAdmin} className="relative w-full max-w-[500px]">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#a78389]" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search images, products, orders..."
              aria-label="Search admin"
              className="h-10 w-full rounded-xl border border-[#f0e2e4] bg-[#fffafb] pr-16 pl-10 text-sm text-[#35151c] outline-none placeholder:text-[#aa9196] focus:border-[#d98998] focus:ring-2 focus:ring-[#d0122d]/10"
            />
            <span className="absolute top-1/2 right-2 hidden -translate-y-1/2 rounded-md border border-[#f0e2e4] bg-white px-2 py-1 text-[10px] text-[#a78389] sm:block">
              Enter
            </span>
          </form>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              href="/"
              className="hidden text-xs font-medium text-[#9b1020] hover:underline sm:inline"
            >
              View site
            </Link>
            <span className="flex size-9 items-center justify-center rounded-full border border-[#f0d7dc] bg-[#fff4f5] text-xs font-semibold text-[#9b1020] xl:hidden">
              {initials || <UserRound className="size-4" />}
            </span>
            <div className="hidden text-right xl:block">
              <p className="max-w-40 truncate text-xs font-semibold text-[#35151c]">
                {email}
              </p>
              <p className="text-[10px] text-[#8d7277]">Site Admin</p>
            </div>
          </div>
        </header>
        <div className="p-3 sm:p-5 lg:p-6">{children}</div>
      </div>
    </div>
  );
}
