"use client";

import Link from "next/link";
import { useSession } from "@/lib/auth-client";
import { roleDashboard } from "@/lib/format";
import { ArrowRight, Home, LayoutDashboard, LockKeyhole, ShieldAlert } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Shown when a signed-in user tries to open another role's dashboard or a
 * resource they don't own. Public on purpose: the server is the real guard,
 * this page just gives the visitor a clear way back.
 */
export default function UnauthorizedPage() {
  const { data: session, isPending } = useSession();
  const user = session?.user as { role?: string | null; name?: string | null } | undefined;
  const dashboardHref = user ? roleDashboard(user.role) : null;

  return (
    <div className="relative overflow-hidden">
      <div className="pixel-grid pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-blush/70 blur-3xl"
        aria-hidden="true"
      />
      <div className="container-page relative py-16 md:py-24">
        <div className="mx-auto max-w-2xl">
          <div className="card-base relative overflow-hidden p-6 shadow-hard sm:p-10">
            <span className="pointer-events-none absolute -right-3 -top-6 select-none font-display text-[140px] font-bold leading-none tracking-tighter text-ink/[0.05] sm:text-[180px]" aria-hidden="true">
              403
            </span>
            <div className="relative">
              <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-ink bg-ink text-lime shadow-hard-sm">
                <ShieldAlert className="h-6 w-6" aria-hidden="true" />
              </span>
              <p className="eyebrow mt-6 flex items-center gap-2 text-primary">
                <span className="inline-flex gap-0.5" aria-hidden="true">
                  <span className="h-2 w-2 bg-primary" />
                  <span className="h-2 w-2 bg-lime" />
                </span>
                Error 403 — Unauthorized
              </p>
              <h1 className="display-2 mt-3 text-ink">This area isn&apos;t part of your workspace.</h1>
              <p className="mt-4 max-w-[56ch] text-[15px] leading-relaxed text-ink-muted">
                {user
                  ? `You're signed in as ${user.name || "a PixelMart user"}, but this page belongs to a different role or account. Each dashboard is protected on the server, so nothing here is accessible by changing the URL.`
                  : "This page is only available to signed-in accounts with the right role. Sign in with the account that has access, or head back to the marketplace."}
              </p>

              <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-ink/10 bg-paper px-4 py-3 text-sm text-ink-muted">
                <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-ink" aria-hidden="true" />
                <span className="leading-relaxed">
                  Roles on PixelMart are fixed: <strong className="font-semibold text-ink">buyer</strong>,{" "}
                  <strong className="font-semibold text-ink">seller</strong> and{" "}
                  <strong className="font-semibold text-ink">admin</strong>. You can&apos;t change your own role — buyers
                  become sellers only after an admin approves a seller application.
                </span>
              </div>

              <div className="mt-7 flex flex-wrap gap-3">
                {!isPending && dashboardHref ? (
                  <Link href={dashboardHref} className={buttonVariants({ variant: "primary", size: "lg" })}>
                    <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                    Go to my dashboard
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                ) : null}
                {!isPending && !user ? (
                  <Link href="/login?redirect=%2Fdashboard" className={buttonVariants({ variant: "primary", size: "lg" })}>
                    Sign in
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                ) : null}
                <Link
                  href="/"
                  className={cn(buttonVariants({ variant: "secondary", size: "lg" }))}
                >
                  <Home className="h-4 w-4" aria-hidden="true" />
                  Back to home
                </Link>
              </div>
            </div>
          </div>

          <p className="mt-6 text-center text-sm text-ink-muted">
            Think this is a mistake?{" "}
            <Link href="/contact" className="font-medium text-primary underline-offset-4 hover:underline">
              Contact support
            </Link>{" "}
            and we&apos;ll take a look.
          </p>
        </div>
      </div>
    </div>
  );
}
