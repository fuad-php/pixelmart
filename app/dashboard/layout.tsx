"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { Role } from "@/lib/types";
import { useSession } from "@/lib/auth-client";
import { roleDashboard } from "@/lib/format";
import { PixelLoader } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { DashboardShell } from "@/components/layout/dashboard-shell";

const ROLES: Role[] = ["buyer", "seller", "admin"];
const MAX_SESSION_RETRIES = 2;

const roleFromPath = (pathname: string): Role | null => {
  const segment = pathname.split("/")[2] || "";
  return (ROLES as string[]).includes(segment) ? (segment as Role) : null;
};

/**
 * Client-side dashboard guard.
 *
 * - Never redirects while the session request is still pending (reload-safe).
 * - A failed session check (network blip, rate limit) is retried before it is ever
 *   treated as "signed out", so a logged-in user is not bounced to /login.
 * - Guests are sent to /login?redirect=<current path>.
 * - Blocked accounts are sent to /account-blocked.
 * - A role visiting another role's workspace is sent to /unauthorized.
 * - `/dashboard` itself forwards to the visitor's role dashboard.
 */
export default function DashboardLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending, error, refetch } = useSession();
  const [retries, setRetries] = useState(0);

  const user = session?.user as
    | { role?: string | null; status?: string | null }
    | undefined;
  const userRole = (user?.role || "buyer") as Role;
  const pathRole = roleFromPath(pathname);

  const sessionCheckFailed = !user && Boolean(error);

  // Back off briefly and re-ask Better Auth while the loader is on screen.
  useEffect(() => {
    if (!sessionCheckFailed || retries >= MAX_SESSION_RETRIES) return;
    const timer = setTimeout(() => {
      setRetries((count) => count + 1);
      void refetch();
    }, 900 * (retries + 1));
    return () => clearTimeout(timer);
  }, [sessionCheckFailed, retries, refetch]);

  const state = useMemo<
    "pending" | "unavailable" | "login" | "blocked" | "mismatch" | "root" | "ok"
  >(() => {
    if (user) {
      if (user.status === "blocked") return "blocked";
      if (!pathRole) return "root";
      if (pathRole !== userRole) return "mismatch";
      return "ok";
    }
    if (sessionCheckFailed) {
      return retries >= MAX_SESSION_RETRIES ? "unavailable" : "pending";
    }
    if (isPending) return "pending";
    return "login";
  }, [user, isPending, sessionCheckFailed, retries, pathRole, userRole]);

  useEffect(() => {
    if (state === "login") {
      const target = pathname && pathname !== "/dashboard" ? pathname : roleDashboard(userRole);
      router.replace(`/login?redirect=${encodeURIComponent(target)}`);
    } else if (state === "blocked") {
      router.replace("/account-blocked");
    } else if (state === "mismatch") {
      router.replace("/unauthorized");
    } else if (state === "root") {
      router.replace(roleDashboard(userRole));
    }
  }, [state, pathname, router, userRole]);

  if (state === "unavailable") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-paper px-6 text-center">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
          Session check paused
        </p>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-ink">
          We couldn&apos;t verify your session just now.
        </h1>
        <p className="max-w-sm text-sm leading-relaxed text-ink-muted">
          This is usually a short connection or rate-limit hiccup — you have not been signed out.
        </p>
        <Button
          type="button"
          onClick={() => {
            setRetries(0);
            void refetch();
          }}
          className="mt-2"
        >
          Try again
        </Button>
      </div>
    );
  }

  if (state !== "ok") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper">
        <PixelLoader
          label={state === "pending" ? "Checking your session" : state === "root" ? "Opening your dashboard" : "Redirecting"}
        />
      </div>
    );
  }

  return <DashboardShell role={pathRole as Role}>{children}</DashboardShell>;
}
