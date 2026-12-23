"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, ExternalLink, Menu, X } from "lucide-react";
import type { Role } from "@/lib/types";
import { useSession } from "@/lib/auth-client";
import { roleLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/brand/logo";
import { Skeleton } from "@/components/ui/skeleton";
import { UserMenu } from "./user-menu";
import {
  DASHBOARD_NAV,
  ROLE_WORKSPACE,
  findActiveNavLabel,
  isNavActive,
  type DashboardNavSection,
} from "./dashboard-nav";

const ROLE_BADGE: Record<Role, string> = {
  buyer: "border-sky/40 bg-sky text-ink",
  seller: "border-lime bg-lime text-ink",
  admin: "border-paper/30 bg-paper text-ink",
};

function SidebarNav({
  role,
  pathname,
  onNavigate,
}: {
  role: Role;
  pathname: string;
  onNavigate?: () => void;
}) {
  const sections: DashboardNavSection[] = DASHBOARD_NAV[role];

  return (
    <nav aria-label={`${roleLabel(role)} dashboard`} className="mt-7 flex-1 space-y-7 overflow-y-auto pr-1 thin-scrollbar">
      {sections.map((section) => (
        <div key={section.label}>
          <p className="px-3 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-paper/40">
            {section.label}
          </p>
          <ul className="mt-2 space-y-1">
            {section.items.map((item) => {
              const active = isNavActive(pathname, item);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-[14px] font-medium transition-colors",
                      active
                        ? "bg-lime text-ink shadow-[2px_2px_0_0_rgba(0,0,0,0.35)]"
                        : "text-paper/70 hover:bg-paper/[0.07] hover:text-paper",
                    )}
                  >
                    <Icon className={cn("h-[18px] w-[18px] shrink-0", active ? "text-ink" : "text-paper/50 group-hover:text-lime")} aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function SidebarBody({
  role,
  pathname,
  onNavigate,
  onClose,
}: {
  role: Role;
  pathname: string;
  onNavigate?: () => void;
  onClose?: () => void;
}) {
  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-ink px-4 pb-5 pt-6 text-paper">
      <div className="pixel-grid-dark pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative flex items-center justify-between px-2">
        <Logo tone="paper" href="/" />
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dashboard menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-paper/20 text-paper transition-colors hover:border-lime hover:text-lime"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <div className="relative mt-6 rounded-xl border border-paper/15 bg-paper/[0.05] p-3.5">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-lime">Workspace</p>
        <p className="mt-1 font-display text-lg font-bold leading-tight tracking-tight">{ROLE_WORKSPACE[role].title}</p>
        <p className="mt-1 text-xs leading-relaxed text-paper/60">{ROLE_WORKSPACE[role].blurb}</p>
        <span
          className={cn(
            "mt-3 inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider",
            ROLE_BADGE[role],
          )}
        >
          {roleLabel(role)} account
        </span>
      </div>

      <SidebarNav role={role} pathname={pathname} onNavigate={onNavigate} />

      <div className="relative mt-5 border-t border-paper/15 pt-4">
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center justify-between rounded-[10px] border border-paper/20 px-3 py-2.5 text-sm font-medium text-paper/80 transition-colors hover:border-lime hover:text-lime"
        >
          <span className="inline-flex items-center gap-2">
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            View marketplace
          </span>
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <p className="mt-3 px-1 font-mono text-[10px] uppercase tracking-[0.16em] text-paper/35">
          PixelMart console · v1.0
        </p>
      </div>
    </div>
  );
}

export interface DashboardShellProps {
  role: Role;
  children: ReactNode;
}

/** Role-aware dashboard frame: ink sidebar (264px), sticky topbar, mobile drawer. */
export function DashboardShell({ role, children }: DashboardShellProps) {
  const pathname = usePathname();
  const { data: session, isPending } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const user = session?.user as
    | { name?: string | null; email?: string | null; image?: string | null; role?: string | null }
    | undefined;
  const pageLabel = findActiveNavLabel(role, pathname);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [mobileOpen]);

  return (
    <div className="min-h-screen bg-paper">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] border-r border-ink lg:block">
        <SidebarBody role={role} pathname={pathname} />
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen ? (
          <div className="fixed inset-0 z-[95] lg:hidden">
            <div
              className="absolute inset-0 animate-fade-in bg-ink/60"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <motion.aside
              initial={{ x: -56, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -56, opacity: 0 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              role="dialog"
              aria-modal="true"
              aria-label="Dashboard menu"
              className="absolute inset-y-0 left-0 w-[86%] max-w-[300px] border-r border-ink shadow-hard-lg"
            >
              <SidebarBody role={role} pathname={pathname} onNavigate={() => setMobileOpen(false)} onClose={() => setMobileOpen(false)} />
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>

      <div className="flex min-h-screen min-w-0 flex-col lg:pl-[264px]">
        <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur-md">
          <div className="flex h-[68px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open dashboard menu"
                aria-expanded={mobileOpen}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-ink bg-surface text-ink shadow-hard-sm lg:hidden"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>
              <div className="min-w-0">
                <p className="hidden font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted sm:block">
                  {roleLabel(role)} dashboard
                </p>
                <p className="truncate font-display text-[17px] font-bold leading-tight tracking-tight text-ink sm:text-lg">
                  {pageLabel}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <Link
                href="/"
                className="hidden items-center gap-1.5 rounded-[10px] border border-ink/20 bg-surface px-3 py-2 text-sm font-medium text-ink transition-colors hover:border-ink hover:bg-lime md:inline-flex"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                View site
              </Link>
              {isPending || !user ? (
                <div className="flex items-center gap-2" aria-hidden="true">
                  <Skeleton className="h-9 w-28 rounded-full" />
                </div>
              ) : (
                <UserMenu user={{ ...user, role: user.role || role }} align="right" />
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <div className="mx-auto w-full max-w-[1400px] animate-fade-in">{children}</div>
        </main>
      </div>
    </div>
  );
}

export default DashboardShell;
