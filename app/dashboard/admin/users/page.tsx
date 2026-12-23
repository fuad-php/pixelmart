"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Eye, Search, ShieldBan, ShieldCheck, UserRound, Users } from "lucide-react";
import { toast } from "sonner";
import type { AccountStatus, AdminUserRow, Meta, Role } from "@/lib/types";
import { ApiError, api, withQuery } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { getErrorMessage } from "@/lib/utils";
import { DashboardHeading } from "@/components/dashboard/page-heading";
import { DashboardError } from "@/components/dashboard/feedback";
import { FilterBar, TableCard, TBody, Td, Th, THead, TableEmpty, Tr } from "@/components/dashboard/table";
import { Pagination } from "@/components/shared/pagination";
import { Avatar } from "@/components/shared/avatar";
import { VerifiedBadge } from "@/components/shared/verified-badge";
import { StatusBadge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input, Select } from "@/components/ui/input";
import { TableSkeleton } from "@/components/ui/skeleton";

const PAGE_LIMIT = 10;

const ROLE_OPTIONS: { value: "" | Role; label: string }[] = [
  { value: "", label: "All roles" },
  { value: "buyer", label: "Buyers" },
  { value: "seller", label: "Sellers" },
  { value: "admin", label: "Admins" },
];

const STATUS_OPTIONS: { value: "" | AccountStatus; label: string }[] = [
  { value: "", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "blocked", label: "Blocked" },
];

const ROLE_VALUES: Role[] = ["buyer", "seller", "admin"];

export default function AdminUsersPage() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<"" | Role>("");
  const [status, setStatus] = useState<"" | AccountStatus>("");
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<AdminUserRow[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [roleBusyId, setRoleBusyId] = useState<string | null>(null);
  const [statusTarget, setStatusTarget] = useState<AdminUserRow | null>(null);
  const [statusBusy, setStatusBusy] = useState(false);

  // Debounced search; any filter change resets to page 1.
  useEffect(() => {
    const timer = setTimeout(() => {
      const next = searchInput.trim();
      if (next !== search) {
        setSearch(next);
        setPage(1);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput, search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data, meta: responseMeta } = await api.get<AdminUserRow[]>(
        withQuery("/api/admin/users", {
          search: search || undefined,
          role: role || undefined,
          status: status || undefined,
          page,
          limit: PAGE_LIMIT,
        }),
      );
      setItems(Array.isArray(data) ? data : []);
      setMeta(responseMeta ?? null);
    } catch (err) {
      setError(getErrorMessage(err, "We could not load users."));
    } finally {
      setLoading(false);
      setLoaded(true);
    }
  }, [search, role, status, page]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const hasFilters = Boolean(role || status || searchInput.trim());

  const clearFilters = () => {
    setRole("");
    setStatus("");
    setSearchInput("");
    setSearch("");
    setPage(1);
  };

  const changeRole = async (user: AdminUserRow, nextRole: Role) => {
    if (nextRole === user.role) return;
    setRoleBusyId(user.id);
    try {
      const { data } = await api.patch<AdminUserRow>(`/api/admin/users/${user.id}/role`, { role: nextRole });
      setItems((previous) => previous.map((item) => (item.id === user.id ? { ...item, ...data } : item)));
      toast.success("Role updated", {
        description: `${user.name || user.email} is now a ${nextRole}.`,
      });
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "";
      toast.error(code === "LAST_ADMIN" ? "Last active admin protected" : "Could not change role", {
        description: getErrorMessage(err, "The role could not be updated."),
      });
    } finally {
      setRoleBusyId(null);
    }
  };

  const confirmStatusChange = async () => {
    if (!statusTarget) return;
    const nextStatus: AccountStatus = statusTarget.status === "blocked" ? "active" : "blocked";
    setStatusBusy(true);
    try {
      const { data } = await api.patch<AdminUserRow>(`/api/admin/users/${statusTarget.id}/status`, {
        status: nextStatus,
      });
      setItems((previous) => previous.map((item) => (item.id === statusTarget.id ? { ...item, ...data } : item)));
      toast.success(nextStatus === "blocked" ? "User blocked" : "User unblocked", {
        description:
          nextStatus === "blocked"
            ? `${statusTarget.name || statusTarget.email} can no longer sign in or use the marketplace.`
            : `${statusTarget.name || statusTarget.email} can sign in and use PixelMart again.`,
      });
      setStatusTarget(null);
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "";
      const title =
        code === "LAST_ADMIN"
          ? "Last active admin protected"
          : code === "CANNOT_BLOCK_SELF"
            ? "You can't block your own account"
            : "Could not update account status";
      toast.error(title, { description: getErrorMessage(err, "The account status could not be updated.") });
      setStatusTarget(null);
    } finally {
      setStatusBusy(false);
    }
  };

  const blocking = statusTarget?.status === "active";

  return (
    <div className="space-y-6">
      <DashboardHeading
        title="Users"
        description="Every PixelMart account. Change roles, block or unblock access and open a user to review their activity. The last active admin can never be demoted or blocked."
      />

      <FilterBar>
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search name or email…"
            aria-label="Search users"
            className="pl-10"
          />
        </div>
        <div className="w-full sm:w-40">
          <Select
            value={role}
            onChange={(event) => {
              setRole(event.target.value as "" | Role);
              setPage(1);
            }}
            aria-label="Filter by role"
          >
            {ROLE_OPTIONS.map((option) => (
              <option key={option.value || "all"} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>
        <div className="w-full sm:w-40">
          <Select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as "" | AccountStatus);
              setPage(1);
            }}
            aria-label="Filter by account status"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value || "all"} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>
        {hasFilters ? (
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            Clear filters
          </Button>
        ) : null}
        <p className="text-sm text-ink-muted sm:ml-auto" aria-live="polite">
          {meta ? (
            <>
              <span className="font-mono font-semibold text-ink">{meta.total}</span> user{meta.total === 1 ? "" : "s"}
              {hasFilters ? " match these filters" : ""}
            </>
          ) : (
            "Loading users…"
          )}
        </p>
      </FilterBar>

      {error && items.length === 0 && !loading ? (
        <DashboardError
          title="We couldn't load users"
          message={error}
          onRetry={() => setReloadKey((value) => value + 1)}
          retrying={loading}
        />
      ) : !loaded ? (
        <TableSkeleton rows={6} />
      ) : (
        <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
          <TableCard
            footer={
              meta && meta.totalPages > 1 ? <Pagination meta={meta} onPageChange={setPage} className="pt-0" /> : undefined
            }
          >
            <THead>
              <Th>User</Th>
              <Th>Role</Th>
              <Th>Status</Th>
              <Th>Verified</Th>
              <Th>Joined</Th>
              <Th className="text-right">Actions</Th>
            </THead>
            <TBody>
              {items.length === 0 ? (
                <TableEmpty colSpan={6}>
                  <div className="mx-auto flex max-w-sm flex-col items-center gap-2">
                    <Users className="h-6 w-6 text-ink-muted" aria-hidden="true" />
                    <p className="font-medium text-ink">No users match these filters</p>
                    <p className="text-sm text-ink-muted">Try a different search term, role or account status.</p>
                    {hasFilters ? (
                      <Button variant="secondary" size="sm" className="mt-1" onClick={clearFilters}>
                        Clear filters
                      </Button>
                    ) : null}
                  </div>
                </TableEmpty>
              ) : (
                items.map((user) => {
                  const roleBusy = roleBusyId === user.id;
                  const isBlocked = user.status === "blocked";
                  return (
                    <Tr key={user.id}>
                      <Td>
                        <div className="flex items-center gap-3">
                          <Avatar name={user.name || user.email} src={user.image} size="md" />
                          <div className="min-w-0 max-w-[240px]">
                            <Link
                              href={`/dashboard/admin/users/${user.id}`}
                              className="block truncate font-display text-[15px] font-bold leading-snug tracking-tight text-ink transition-colors hover:text-primary"
                            >
                              {user.name || "Unnamed user"}
                            </Link>
                            <p className="truncate font-mono text-[11px] text-ink-muted">{user.email}</p>
                          </div>
                        </div>
                      </Td>
                      <Td>
                        <Select
                          value={user.role}
                          onChange={(event) => void changeRole(user, event.target.value as Role)}
                          disabled={roleBusy || statusBusy}
                          aria-label={`Role for ${user.name || user.email}`}
                          className="w-auto min-w-[118px] text-sm"
                        >
                          {ROLE_VALUES.map((value) => (
                            <option key={value} value={value}>
                              {value.charAt(0).toUpperCase() + value.slice(1)}
                            </option>
                          ))}
                        </Select>
                      </Td>
                      <Td>
                        <StatusBadge status={user.status} />
                      </Td>
                      <Td>
                        {user.verified ? (
                          <VerifiedBadge />
                        ) : (
                          <span className="font-mono text-[11px] text-ink-muted">—</span>
                        )}
                      </Td>
                      <Td>
                        <span className="whitespace-nowrap font-mono text-xs text-ink-muted">
                          {formatDate(user.createdAt)}
                        </span>
                      </Td>
                      <Td className="text-right">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <Link
                            href={`/dashboard/admin/users/${user.id}`}
                            className={buttonVariants({ variant: "secondary", size: "sm" })}
                            title="View user details"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            View
                          </Link>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setStatusTarget(user)}
                            disabled={roleBusy}
                            className={
                              isBlocked ? "text-success hover:bg-success/10" : "text-ink-muted hover:text-danger"
                            }
                            title={isBlocked ? "Unblock this user" : "Block this user"}
                          >
                            {isBlocked ? (
                              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <ShieldBan className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            {isBlocked ? "Unblock" : "Block"}
                          </Button>
                        </div>
                      </Td>
                    </Tr>
                  );
                })
              )}
            </TBody>
          </TableCard>
        </div>
      )}

      <p className="flex items-start gap-2 px-1 text-xs leading-relaxed text-ink-muted">
        <UserRound className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Blocking an account immediately cuts off access to every protected API route — blocked users can&apos;t sign in,
        buy, sell, review or download until unblocked. The last active admin can never be demoted or blocked.
      </p>

      <ConfirmDialog
        open={Boolean(statusTarget)}
        onClose={() => {
          if (!statusBusy) setStatusTarget(null);
        }}
        onConfirm={() => void confirmStatusChange()}
        title={blocking ? "Block this account?" : "Unblock this account?"}
        description={
          statusTarget
            ? blocking
              ? `${statusTarget.name || statusTarget.email} will be signed out and blocked from buying, selling, reviewing and downloading. You can unblock them at any time.`
              : `${statusTarget.name || statusTarget.email} will be able to sign in and use PixelMart again.`
            : ""
        }
        confirmLabel={blocking ? "Block account" : "Unblock account"}
        variant={blocking ? "danger" : "primary"}
        loading={statusBusy}
      />
    </div>
  );
}
