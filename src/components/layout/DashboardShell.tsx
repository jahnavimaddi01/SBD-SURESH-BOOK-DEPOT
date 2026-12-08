
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookMarked,
  Database,
  LogOut,
  Menu,
  Search,
  UserCheck,
  X,
} from "lucide-react";
import { getNavigationItems } from "./navigation";
import type { SessionUser } from "@/lib/session";

interface DashboardShellProps {
  children: React.ReactNode;
  user: SessionUser | null;
}

export function DashboardShell({
  children,
  user,
}: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  if (pathname === "/login" || !user) {
    return <>{children}</>;
  }

  const navigation = getNavigationItems(user);

  const activeItem =
    navigation.find((item) =>
      item.href === "/"
        ? pathname === "/"
        : pathname.startsWith(item.href)
    ) ?? navigation[0];

  const roleLabel =
    user.role === "OWNER"
      ? "OWNER"
      : user.role === "PARTNER"
        ? "PARTNER"
        : user.role === "SBL_STAFF"
          ? "SBL STAFF"
          : "SBD STAFF";

  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      const response = await fetch("/api/logout", {
        method: "POST",
      });

      if (response.ok) {
        router.replace("/login");
        router.refresh();
      } else {
        setLoggingOut(false);
        alert("Unable to log out. Please try again.");
      }
    } catch {
      setLoggingOut(false);
      alert("Unable to log out. Please try again.");
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:flex">
      {mobileMenuOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 shrink-0 flex-col bg-[#0B1528] text-slate-100 shadow-xl transition-transform duration-200 ease-out lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-800/80 px-5 py-5">
          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-950/50">
              <BookMarked className="h-5 w-5" />
            </div>

            <div>
              <p className="text-base font-semibold tracking-tight text-white">
                Suresh Book Depot
              </p>
              <p className="text-xs font-medium tracking-wide text-blue-300">
                Since 1977 Â· SBD + SBL System
              </p>
            </div>
          </Link>

          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav
          aria-label="Business navigation"
          className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
        >
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Business Management
          </p>

          {navigation.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-blue-600 text-white shadow-sm shadow-blue-950/40"
                    : "text-slate-300 hover:bg-slate-800/75 hover:text-white"
                }`}
              >
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 ${
                    isActive
                      ? "text-white"
                      : "text-slate-400 group-hover:text-blue-300"
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-800/80 p-4">
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-300">
              <Database className="h-4 w-4 shrink-0" />
              <span>Business Workspace</span>
            </div>

            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              SBD retail, SBL wholesale and common godown management.
            </p>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                aria-label="Open navigation menu"
                onClick={() => setMobileMenuOpen(true)}
                className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>

              <div className="min-w-0">
                <h1 className="truncate text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">
                  {activeItem.label}
                </h1>
                <p className="hidden truncate text-xs text-slate-500 sm:block">
                  {activeItem.description}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative hidden md:block">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  readOnly
                  aria-label="Search preview"
                  placeholder="Search books, ISBN, orders"
                  className="w-64 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-9 text-xs text-slate-600 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 sm:flex">
                <UserCheck className="h-4 w-4 text-blue-600" />
                <div>
                  <p className="text-xs font-medium text-slate-700">
                    {user.name}
                  </p>
                  <p className="text-[10px] text-slate-500">
                    {roleLabel}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">
                  {loggingOut ? "Logging out..." : "Logout"}
                </span>
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}

