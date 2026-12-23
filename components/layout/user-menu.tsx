"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, LayoutDashboard, LogOut, UserRound } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { clearTokenCache } from "@/lib/api";
import { roleDashboard, roleLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/shared/avatar";

export interface UserMenuUser {
  name?: string | null;
  email?: string | null;
  image?: string | null;
  role?: string | null;
}

export interface UserMenuProps {
  user: UserMenuUser;
  /** `paper` for dark surfaces (dashboard sidebar), `ink` for the light navbar. */
  tone?: "ink" | "paper";
  align?: "left" | "right";
  className?: string;
}

export function UserMenu({ user, tone = "ink", align = "right", className }: UserMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const role = user.role || "buyer";

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const handleSignOut = async () => {
    setOpen(false);
    try {
      await authClient.signOut();
    } catch {
      // Even if the network call fails, clear local state so the UI is not stuck.
    }
    clearTokenCache();
    // Full navigation (instead of a client-side router.replace) guarantees the dashboard
    // guard cannot race us back to /login and that every in-memory store is reset.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/");
  };

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Open account menu"
        className={cn(
          "inline-flex items-center gap-2 rounded-full border py-1 pl-1 pr-2 transition-colors",
          tone === "paper"
            ? "border-paper/20 bg-paper/5 text-paper hover:border-lime"
            : "border-ink/20 bg-surface text-ink hover:border-ink",
        )}
      >
        <Avatar name={user.name} src={user.image} size="xs" />
        <span className={cn("hidden max-w-[110px] truncate text-sm font-medium sm:block", tone === "paper" ? "text-paper" : "text-ink")}>
          {user.name || "Account"}
        </span>
        <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} aria-hidden="true" />
      </button>

      {open ? (
        <div
          role="menu"
          className={cn(
            "absolute top-[calc(100%+10px)] z-50 w-64 animate-fade-in rounded-2xl border border-ink bg-surface p-2 text-ink shadow-hard",
            align === "right" ? "right-0" : "left-0",
          )}
        >
          <div className="border-b border-line px-3 pb-3 pt-2">
            <p className="truncate font-display text-[15px] font-bold leading-tight">{user.name || "PixelMart user"}</p>
            <p className="mt-0.5 truncate text-xs text-ink-muted">{user.email}</p>
            <span className="mt-2 inline-flex items-center rounded-full border border-ink/15 bg-paper px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
              {roleLabel(role)} account
            </span>
          </div>
          <div className="py-1.5">
            <Link
              href={roleDashboard(role)}
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-paper"
            >
              <LayoutDashboard className="h-4 w-4 text-ink-muted" aria-hidden="true" />
              Dashboard
            </Link>
            <Link
              href={`${roleDashboard(role)}/profile`}
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-paper"
            >
              <UserRound className="h-4 w-4 text-ink-muted" aria-hidden="true" />
              Profile
            </Link>
          </div>
          <div className="border-t border-line pt-1.5">
            <button
              type="button"
              role="menuitem"
              onClick={handleSignOut}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-danger transition-colors hover:bg-danger/10"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign out
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default UserMenu;
