"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LogOut, Menu, ShieldCheck, Truck, UserRound, X } from "lucide-react";

import { logoutAction } from "@/lib/auth/actions";
import type { SessionProfile } from "@/lib/auth/types";
import { cn } from "@/lib/cn";
import { navGroups, roleLabels, type NavItem } from "@/lib/navigation";

export function AppShell({
  profile,
  children,
}: {
  profile: SessionProfile;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const pageRef = useRef<HTMLDivElement>(null);
  const openButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);
  const [isDrawerOpen, setDrawerOpen] = useState(false);
  const [lastPathname, setLastPathname] = useState(pathname);

  // Close the drawer when navigation happens (including back/forward) by
  // adjusting state during render rather than inside an effect.
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setDrawerOpen(false);
  }

  useEffect(() => {
    if (isDrawerOpen) {
      wasOpenRef.current = true;
      closeButtonRef.current?.focus();

      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";

      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") {
          setDrawerOpen(false);
        }
      };

      document.addEventListener("keydown", handleKeyDown);

      return () => {
        document.body.style.overflow = previousOverflow;
        document.removeEventListener("keydown", handleKeyDown);
      };
    }

    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      openButtonRef.current?.focus();
    }
  }, [isDrawerOpen]);

  return (
    <div className="min-h-dvh bg-slate-50">
      {/* While the drawer is open the rest of the page is inert, so keyboard
          and assistive-technology focus stays inside the dialog. */}
      <div ref={pageRef} inert={isDrawerOpen}>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-navy-900 focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          Skip to main content
        </a>

        <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 lg:block">
          <SidebarContent pathname={pathname} profile={profile} />
        </aside>

        <div className="lg:pl-72">
          <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-lg bg-navy-950 text-brand-400">
                <Truck className="size-[18px]" aria-hidden />
              </span>
              <div className="leading-tight">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Vijay Travels
                </p>
                <p className="text-sm font-semibold text-slate-900">
                  Transport Parcel System
                </p>
              </div>
            </div>

            <button
              ref={openButtonRef}
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation"
              aria-expanded={isDrawerOpen}
              aria-controls="mobile-navigation"
              className="flex size-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
            >
              <Menu className="size-5" aria-hidden />
            </button>
          </header>

          <main
            id="main-content"
            tabIndex={-1}
            className="mx-auto w-full max-w-6xl px-4 py-7 outline-none sm:px-6 sm:py-9 lg:px-10 lg:py-12"
          >
            {children}
          </main>
        </div>
      </div>

      <div
        className={cn(
          "fixed inset-0 z-50 lg:hidden",
          !isDrawerOpen && "pointer-events-none",
        )}
        aria-hidden={!isDrawerOpen}
        inert={!isDrawerOpen}
      >
        <button
          type="button"
          tabIndex={-1}
          aria-label="Close navigation"
          onClick={() => setDrawerOpen(false)}
          className={cn(
            "absolute inset-0 h-full w-full bg-navy-950/60 transition-opacity duration-200",
            isDrawerOpen ? "opacity-100" : "opacity-0",
          )}
        />

        <div
          id="mobile-navigation"
          role="dialog"
          aria-modal="true"
          aria-label="Main navigation"
          className={cn(
            "absolute inset-y-0 left-0 w-72 max-w-[85vw] shadow-2xl transition-transform duration-200 ease-out",
            isDrawerOpen ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <SidebarContent
            pathname={pathname}
            profile={profile}
            onNavigate={() => setDrawerOpen(false)}
          />

          <button
            ref={closeButtonRef}
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close navigation"
            className="absolute right-3 top-4 flex size-10 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}

function SidebarContent({
  profile,
  pathname,
  onNavigate,
}: {
  profile: SessionProfile;
  pathname: string;
  onNavigate?: () => void;
}) {
  const isAdmin = profile.role === "admin";
  const initials = getInitials(profile.full_name);

  return (
    <div className="flex h-full flex-col bg-navy-950 text-slate-200">
      <Link
        href="/dashboard"
        onClick={onNavigate}
        className="flex items-center gap-3 px-5 pb-5 pt-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-inset"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-500 text-navy-950 shadow-lg shadow-black/25">
          <Truck className="size-5" strokeWidth={2.25} aria-hidden />
        </span>
        <span className="min-w-0">
          <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-brand-400">
            Vijay Travels
          </span>
          <span className="mt-0.5 block text-sm font-semibold leading-snug text-white">
            Transport Parcel System
          </span>
        </span>
      </Link>

      <nav
        aria-label="Main navigation"
        className="flex-1 space-y-6 overflow-y-auto px-3 py-4"
      >
        {navGroups.map((group) => {
          const items = group.items.filter(
            (item) => !item.adminOnly || isAdmin,
          );

          if (items.length === 0) {
            return null;
          }

          return (
            <div key={group.label}>
              <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                {group.label}
              </p>
              <ul className="space-y-1">
                {items.map((item) => (
                  <li key={item.href}>
                    <NavLink
                      item={item}
                      isActive={pathname === item.href}
                      onNavigate={onNavigate}
                    />
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3">
        <div className="rounded-xl bg-white/[0.04] p-3 ring-1 ring-white/10">
          <div className="flex items-center gap-3">
            <span
              aria-hidden
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-500/15 text-xs font-semibold text-brand-300 ring-1 ring-brand-400/30"
            >
              {initials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-white">
                {profile.full_name}
              </p>
              <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-400">
                {isAdmin ? (
                  <ShieldCheck className="size-3" aria-hidden />
                ) : (
                  <UserRound className="size-3" aria-hidden />
                )}
                {roleLabels[profile.role]}
              </p>
            </div>
          </div>

          <form action={logoutAction} className="mt-3">
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-slate-300 transition hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
            >
              <LogOut className="size-3.5" aria-hidden />
              Sign out
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function NavLink({
  item,
  isActive,
  onNavigate,
}: {
  item: NavItem;
  isActive: boolean;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400",
        isActive
          ? "bg-white/[0.08] text-white shadow-sm ring-1 ring-white/10"
          : "text-slate-400 hover:bg-white/[0.05] hover:text-slate-100",
      )}
    >
      <Icon
        aria-hidden
        className={cn(
          "size-[18px] shrink-0 transition-colors",
          isActive
            ? "text-brand-400"
            : "text-slate-500 group-hover:text-slate-300",
        )}
      />
      <span className="truncate">{item.label}</span>
      {isActive ? (
        <span
          aria-hidden
          className="ml-auto size-1.5 rounded-full bg-brand-400"
        />
      ) : null}
    </Link>
  );
}

function getInitials(fullName: string): string {
  const initials = fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return initials || "U";
}
