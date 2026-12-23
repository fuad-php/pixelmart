"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { ArrowRight, LayoutDashboard, Menu, ShoppingBag, X } from "lucide-react";
import { useSession } from "@/lib/auth-client";
import { useCartStore } from "@/lib/cart-store";
import { roleDashboard, roleLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/brand/logo";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { UserMenu } from "./user-menu";

const NAV_LINKS = [
  { href: "/", label: "Home", exact: true },
  { href: "/explore", label: "Explore", exact: false },
  { href: "/become-a-seller", label: "Become a Seller", exact: false },
];

function CartButton({ onNavigate }: { onNavigate?: () => void }) {
  const items = useCartStore((state) => state.items);
  const hydrated = useCartStore((state) => state.hydrated);
  const count = hydrated ? items.length : 0;

  return (
    <Link
      href="/checkout"
      onClick={onNavigate}
      aria-label={`Cart with ${count} item${count === 1 ? "" : "s"}`}
      className="relative inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-ink/20 bg-surface text-ink transition-colors hover:border-ink hover:bg-lime"
    >
      <ShoppingBag className="h-[18px] w-[18px]" aria-hidden="true" />
      {count > 0 ? (
        <span className="absolute -right-1.5 -top-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full border border-ink bg-primary px-1 font-mono text-[10px] font-bold text-white">
          {count}
        </span>
      ) : null}
    </Link>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const { data: session, isPending } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const user = session?.user as
    | { name?: string | null; email?: string | null; image?: string | null; role?: string | null }
    | undefined;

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

  const isActive = (href: string, exact: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-paper/90 backdrop-blur-md">
      <div className="container-page flex h-[72px] items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          <Logo />
          <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
            {NAV_LINKS.map((link) => {
              const active = isActive(link.href, link.exact);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative rounded-lg px-3.5 py-2 text-[15px] font-medium transition-colors",
                    active ? "text-ink" : "text-ink-muted hover:text-ink",
                  )}
                >
                  {link.label}
                  {active ? (
                    <span className="absolute inset-x-3.5 -bottom-[1px] h-[3px] rounded-full bg-lime ring-1 ring-ink/10" aria-hidden="true" />
                  ) : null}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden items-center gap-3 lg:flex">
            <CartButton />
            {isPending ? (
              <div className="flex items-center gap-2" aria-hidden="true">
                <Skeleton className="h-10 w-24 rounded-[10px]" />
                <Skeleton className="h-10 w-10 rounded-full" />
              </div>
            ) : user ? (
              <>
                <Link href={roleDashboard(user.role)} className={buttonVariants({ variant: "secondary", size: "sm" })}>
                  <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                  Dashboard
                </Link>
                <UserMenu user={user} />
              </>
            ) : (
              <>
                <Link href="/login" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                  Log in
                </Link>
                <Link href="/register" className={buttonVariants({ variant: "primary", size: "sm" })}>
                  Register
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <CartButton />
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              aria-expanded={mobileOpen}
              className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-ink bg-surface text-ink shadow-hard-sm"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {mobileOpen ? (
        <div className="fixed inset-0 z-[90] lg:hidden">
          <div className="absolute inset-0 animate-fade-in bg-ink/55" onClick={() => setMobileOpen(false)} aria-hidden="true" />
          <motion.div
            initial={{ x: 48, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            role="dialog"
            aria-modal="true"
            aria-label="Site menu"
            className="absolute right-0 top-0 flex h-full w-[88%] max-w-sm flex-col overflow-y-auto border-l border-ink bg-paper p-5 shadow-hard-lg"
          >
            <div className="flex items-center justify-between">
              <Logo />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-ink bg-surface text-ink shadow-hard-sm"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="Mobile" className="mt-8 flex flex-col gap-1">
              {NAV_LINKS.map((link) => {
                const active = isActive(link.href, link.exact);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center justify-between rounded-xl border px-4 py-3.5 font-display text-lg font-bold tracking-tight transition-colors",
                      active ? "border-ink bg-lime text-ink shadow-hard-sm" : "border-transparent text-ink hover:border-ink/20 hover:bg-surface",
                    )}
                  >
                    {link.label}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                );
              })}
              <Link
                href="/explore?sort=best_selling"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between rounded-xl border border-transparent px-4 py-3.5 font-display text-lg font-bold tracking-tight text-ink transition-colors hover:border-ink/20 hover:bg-surface"
              >
                Best sellers
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </nav>

            <div className="mt-auto border-t border-line pt-5">
              {isPending ? (
                <div className="space-y-2" aria-hidden="true">
                  <Skeleton className="h-11 w-full rounded-[10px]" />
                  <Skeleton className="h-11 w-full rounded-[10px]" />
                </div>
              ) : user ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-ink">{user.name || "PixelMart user"}</p>
                      <p className="truncate text-xs text-ink-muted">{user.email}</p>
                    </div>
                    <span className="rounded-full border border-ink/15 bg-paper px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                      {roleLabel(user.role)}
                    </span>
                  </div>
                  <Link
                    href={roleDashboard(user.role)}
                    onClick={() => setMobileOpen(false)}
                    className={cn(buttonVariants({ variant: "primary", size: "md" }), "w-full")}
                  >
                    <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                    Go to dashboard
                  </Link>
                  <Link
                    href={`${roleDashboard(user.role)}/profile`}
                    onClick={() => setMobileOpen(false)}
                    className={cn(buttonVariants({ variant: "secondary", size: "md" }), "w-full")}
                  >
                    Profile
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <Link href="/login" onClick={() => setMobileOpen(false)} className={buttonVariants({ variant: "secondary", size: "md" })}>
                    Log in
                  </Link>
                  <Link href="/register" onClick={() => setMobileOpen(false)} className={buttonVariants({ variant: "primary", size: "md" })}>
                    Register
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      ) : null}
    </header>
  );
}

export default Navbar;
