"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  ClipboardList,
  ExternalLink,
  FileText,
  Heart,
  Mail,
  Package,
  Phone,
  ReceiptText,
  ShieldBan,
  ShieldCheck,
  ShoppingBag,
  Store,
  UserRound,
  UserSearch,
} from "lucide-react";
import { toast } from "sonner";
import type { AccountStatus, AdminUserDetail, AdminUserRow, Role } from "@/lib/types";
import { ApiError, api } from "@/lib/api";
import { formatDate, formatDateTime, formatNumber, formatUsd } from "@/lib/format";
import { cn, getErrorMessage } from "@/lib/utils";
import { DashboardHeading } from "@/components/dashboard/page-heading";
import { DashboardError, DetailRow, Panel } from "@/components/dashboard/feedback";
import { StatCard } from "@/components/dashboard/stat-card";
import { Avatar } from "@/components/shared/avatar";
import { VerifiedBadge } from "@/components/shared/verified-badge";
import { StatusBadge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Select } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

const ROLE_VALUES: Role[] = ["buyer", "seller", "admin"];

function DetailSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading user details">
      <div className="space-y-2">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-4 w-[26rem] max-w-full" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <Skeleton key={index} className="h-32 w-full rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <div className="card-base space-y-4 p-6">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
          <div className="card-base space-y-4 p-6">
            <Skeleton className="h-6 w-44" />
            <Skeleton className="h-4 w-full" />
          </div>
        </div>
        <div className="space-y-6">
          <div className="card-base space-y-3 p-5">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-11 w-full rounded-[10px]" />
            <Skeleton className="h-11 w-full rounded-[10px]" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminUserDetailPage() {
  const params = useParams<{ id: string }>();
  const userId = params?.id || "";

  const [user, setUser] = useState<AdminUserDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [roleBusy, setRoleBusy] = useState(false);
  const [confirmStatus, setConfirmStatus] = useState(false);
  const [statusBusy, setStatusBusy] = useState(false);

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError("");
    setNotFound(false);
    try {
      const { data } = await api.get<AdminUserDetail>(`/api/admin/users/${userId}`);
      setUser(data);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 404 || err.status === 400)) setNotFound(true);
      else setError(getErrorMessage(err, "We could not load this user."));
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const changeRole = async (nextRole: Role) => {
    if (!user || nextRole === user.role) return;
    setRoleBusy(true);
    try {
      const { data } = await api.patch<AdminUserRow>(`/api/admin/users/${user.id}/role`, { role: nextRole });
      setUser((previous) => (previous ? { ...previous, ...data } : previous));
      toast.success("Role updated", { description: `${user.name || user.email} is now a ${nextRole}.` });
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "";
      toast.error(code === "LAST_ADMIN" ? "Last active admin protected" : "Could not change role", {
        description: getErrorMessage(err, "The role could not be updated."),
      });
    } finally {
      setRoleBusy(false);
    }
  };

  const changeStatus = async () => {
    if (!user) return;
    const nextStatus: AccountStatus = user.status === "blocked" ? "active" : "blocked";
    setStatusBusy(true);
    try {
      const { data } = await api.patch<AdminUserRow>(`/api/admin/users/${user.id}/status`, { status: nextStatus });
      setUser((previous) => (previous ? { ...previous, ...data } : previous));
      toast.success(nextStatus === "blocked" ? "User blocked" : "User unblocked", {
        description:
          nextStatus === "blocked"
            ? `${user.name || user.email} can no longer sign in or use the marketplace.`
            : `${user.name || user.email} can sign in and use PixelMart again.`,
      });
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "";
      const title =
        code === "LAST_ADMIN"
          ? "Last active admin protected"
          : code === "CANNOT_BLOCK_SELF"
            ? "You can't block your own account"
            : "Could not update account status";
      toast.error(title, { description: getErrorMessage(err, "The account status could not be updated.") });
    } finally {
      setStatusBusy(false);
      setConfirmStatus(false);
    }
  };

  if (loading && !user && !notFound && !error) return <DetailSkeleton />;

  if (notFound) {
    return (
      <div className="space-y-6">
        <DashboardHeading title="User not found" description="We couldn't find an account with that id." />
        <div className="card-base flex flex-col items-center px-6 py-14 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-ink/15 bg-paper text-ink">
            <UserSearch className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 font-display text-xl font-bold tracking-tight text-ink">This account doesn&apos;t exist</h2>
          <p className="mt-1.5 max-w-md text-sm leading-relaxed text-ink-muted">
            It may have been removed, or the link is incorrect. Head back to the user list to find who you&apos;re looking
            for.
          </p>
          <Link href="/dashboard/admin/users" className={cn(buttonVariants({ variant: "primary", size: "md" }), "mt-5")}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to users
          </Link>
        </div>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="space-y-6">
        <DashboardHeading title="User details" description="Review an account, its activity and its access." />
        <DashboardError
          title="We couldn't load this user"
          message={error || "Something went wrong while loading this account."}
          onRetry={() => setReloadKey((value) => value + 1)}
          retrying={loading}
        />
      </div>
    );
  }

  const isBlocked = user.status === "blocked";
  const verification = user.verification || { status: "none" as const };
  const store = user.store || {};
  const hasStore = Boolean(store.name || store.description || store.portfolioUrl || store.contactPhone);

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/dashboard/admin/users"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-muted transition-colors hover:text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          All users
        </Link>
      </div>

      <DashboardHeading
        title={user.name || "Unnamed user"}
        description={`${user.email} · joined ${formatDate(user.createdAt)}`}
        actions={
          <>
            {user.role === "seller" ? (
              <Link href={`/creators/${user.id}`} className={buttonVariants({ variant: "secondary", size: "md" })}>
                <Store className="h-4 w-4" aria-hidden="true" />
                Storefront
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : null}
            <Button
              variant={isBlocked ? "lime" : "danger"}
              size="md"
              onClick={() => setConfirmStatus(true)}
              loading={statusBusy}
            >
              {!statusBusy ? (
                isBlocked ? (
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ShieldBan className="h-4 w-4" aria-hidden="true" />
                )
              ) : null}
              {isBlocked ? "Unblock account" : "Block account"}
            </Button>
          </>
        }
      />

      {/* Identity card */}
      <div className="card-base flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex min-w-0 items-center gap-4">
          <Avatar name={user.name || user.email} src={user.image} size="lg" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate font-display text-xl font-bold tracking-tight text-ink">
                {user.name || "Unnamed user"}
              </h2>
              <StatusBadge status={user.role} />
              <StatusBadge status={user.status} />
              {user.verified ? <VerifiedBadge label="Verified seller" /> : null}
            </div>
            <p className="mt-1 flex items-center gap-1.5 truncate font-mono text-sm text-ink-muted">
              <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {user.email}
            </p>
            <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                Member since {formatDate(user.createdAt)}
              </span>
              {user.phone ? (
                <span className="inline-flex items-center gap-1.5 font-mono">
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  {user.phone}
                </span>
              ) : null}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-col gap-1.5 sm:items-end">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
            Account ID
          </span>
          <code className="rounded-md border border-line bg-paper px-2 py-1 font-mono text-[11px] text-ink">
            {user.id}
          </code>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Paid orders"
          value={formatNumber(user.stats?.paidOrders ?? 0)}
          hint="Completed purchases as a buyer"
          icon={ReceiptText}
          tone="primary"
        />
        <StatCard
          label="Lifetime spend"
          value={formatUsd(user.stats?.totalSpent ?? 0)}
          hint="Total paid across verified orders"
          icon={ShoppingBag}
          tone="lime"
        />
        <StatCard
          label="Products listed"
          value={formatNumber(user.stats?.products ?? 0)}
          hint="All statuses, as a seller"
          icon={Package}
          tone="sky"
        />
        <StatCard
          label="Wishlist items"
          value={formatNumber(user.wishlistCount ?? 0)}
          hint="Products saved for later"
          icon={Heart}
          tone="blush"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* Left column */}
        <div className="min-w-0 space-y-6">
          <Panel title="Profile" description="Public and private details stored on this account.">
            <dl>
              <DetailRow label="Display name">{user.name || "—"}</DetailRow>
              <DetailRow label="Email">
                <span className="font-mono text-sm">{user.email}</span>
              </DetailRow>
              <DetailRow label="Phone">
                <span className="font-mono text-sm">{user.phone || "—"}</span>
              </DetailRow>
              <DetailRow label="Bio">
                {user.bio ? (
                  <span className="block max-w-md whitespace-pre-line text-left text-sm font-normal leading-relaxed text-ink-muted sm:text-right">
                    {user.bio}
                  </span>
                ) : (
                  "—"
                )}
              </DetailRow>
              <DetailRow label="Email verified">{user.verified ? "Yes — verified seller" : "Not verified"}</DetailRow>
              <DetailRow label="Account created">{formatDateTime(user.createdAt)}</DetailRow>
            </dl>
          </Panel>

          {hasStore ? (
            <Panel title="Store details" description="Saved when this account became a seller.">
              <dl>
                <DetailRow label="Store name">{store.name || "—"}</DetailRow>
                <DetailRow label="Description">
                  {store.description ? (
                    <span className="block max-w-md whitespace-pre-line text-left text-sm font-normal leading-relaxed text-ink-muted sm:text-right">
                      {store.description}
                    </span>
                  ) : (
                    "—"
                  )}
                </DetailRow>
                <DetailRow label="Business phone">
                  <span className="font-mono text-sm">{store.contactPhone || "—"}</span>
                </DetailRow>
                <DetailRow label="Portfolio">
                  {store.portfolioUrl ? (
                    <a
                      href={store.portfolioUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline"
                    >
                      {store.portfolioUrl.replace(/^https?:\/\//, "").slice(0, 36)}
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  ) : (
                    "—"
                  )}
                </DetailRow>
              </dl>
            </Panel>
          ) : null}

          <Panel
            title="Seller verification"
            description="Business document submitted for the verified badge."
            action={<StatusBadge status={verification.status} />}
          >
            {verification.status === "none" ? (
              <div className="flex items-start gap-2.5 rounded-xl border border-ink/10 bg-paper px-4 py-3.5 text-sm leading-relaxed text-ink-muted">
                <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-ink" aria-hidden="true" />
                <span>This account hasn&apos;t submitted a verification request.</span>
              </div>
            ) : (
              <>
                <dl>
                  <DetailRow label="Legal name">{verification.legalName || "—"}</DetailRow>
                  <DetailRow label="Business type">{verification.businessType || "—"}</DetailRow>
                  <DetailRow label="Contact phone">
                    <span className="font-mono text-sm">{verification.contactPhone || "—"}</span>
                  </DetailRow>
                  <DetailRow label="Document">
                    {verification.documentUrl ? (
                      <a
                        href={verification.documentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 font-semibold text-primary underline-offset-4 hover:underline"
                      >
                        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                        Open document
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    ) : (
                      "—"
                    )}
                  </DetailRow>
                  <DetailRow label="Submitted">
                    {verification.submittedAt ? formatDateTime(verification.submittedAt) : "—"}
                  </DetailRow>
                  <DetailRow label="Reviewed">
                    {verification.reviewedAt ? formatDateTime(verification.reviewedAt) : "Awaiting review"}
                  </DetailRow>
                  {verification.rejectionReason ? (
                    <DetailRow label="Rejection reason">
                      <span className="text-danger">{verification.rejectionReason}</span>
                    </DetailRow>
                  ) : null}
                </dl>
                {verification.status === "pending" ? (
                  <Link
                    href="/dashboard/admin/verifications"
                    className={cn(buttonVariants({ variant: "primary", size: "sm" }), "mt-4")}
                  >
                    <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                    Review in verification queue
                  </Link>
                ) : null}
              </>
            )}
          </Panel>

          <Panel title="Seller application" description="The application that promoted this account, if any.">
            {user.application ? (
              <dl>
                <DetailRow label="Status">
                  <StatusBadge status={user.application.status} />
                </DetailRow>
                <DetailRow label="Store name">{user.application.storeName || "—"}</DetailRow>
                <DetailRow label="Submitted">{formatDate(user.application.createdAt)}</DetailRow>
                <DetailRow label="Reviewed">
                  {user.application.reviewedAt ? formatDate(user.application.reviewedAt) : "Not reviewed yet"}
                </DetailRow>
                {user.application.rejectionReason ? (
                  <DetailRow label="Reason">
                    <span className="text-danger">{user.application.rejectionReason}</span>
                  </DetailRow>
                ) : null}
              </dl>
            ) : (
              <div className="flex items-start gap-2.5 rounded-xl border border-ink/10 bg-paper px-4 py-3.5 text-sm leading-relaxed text-ink-muted">
                <ClipboardList className="mt-0.5 h-4 w-4 shrink-0 text-ink" aria-hidden="true" />
                <span>No seller application is on file for this account.</span>
              </div>
            )}
          </Panel>
        </div>

        {/* Right column */}
        <aside className="space-y-6">
          <Panel title="Access controls" description="Changes apply immediately on this account's next request.">
            <div className="space-y-5">
              <div>
                <label
                  htmlFor="admin-user-role"
                  className="mb-1.5 block text-sm font-medium text-ink"
                >
                  Role
                </label>
                <Select
                  id="admin-user-role"
                  value={user.role}
                  onChange={(event) => void changeRole(event.target.value as Role)}
                  disabled={roleBusy || statusBusy}
                  aria-label="Change user role"
                >
                  {ROLE_VALUES.map((value) => (
                    <option key={value} value={value}>
                      {value.charAt(0).toUpperCase() + value.slice(1)}
                    </option>
                  ))}
                </Select>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                  Buyers can shop and review, sellers can list products, admins moderate the marketplace. The last active
                  admin can&apos;t be demoted.
                </p>
              </div>

              <div className="border-t border-line pt-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-ink">Account status</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                      {isBlocked
                        ? "Blocked accounts are locked out of every protected route."
                        : "Active accounts can sign in and use the marketplace."}
                    </p>
                  </div>
                  <StatusBadge status={user.status} />
                </div>
                <Button
                  variant={isBlocked ? "lime" : "danger"}
                  size="md"
                  className="mt-3 w-full"
                  onClick={() => setConfirmStatus(true)}
                  loading={statusBusy}
                >
                  {!statusBusy ? (
                    isBlocked ? (
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <ShieldBan className="h-4 w-4" aria-hidden="true" />
                    )
                  ) : null}
                  {isBlocked ? "Unblock account" : "Block account"}
                </Button>
              </div>
            </div>
          </Panel>

          <Panel title="Quick links" description="Jump to related moderation views.">
            <div className="space-y-2">
              <Link
                href="/dashboard/admin/users"
                className="flex items-center justify-between gap-3 rounded-xl border border-line bg-paper px-3.5 py-3 text-sm font-medium text-ink transition-colors hover:border-ink"
              >
                <span className="inline-flex items-center gap-2">
                  <UserRound className="h-4 w-4" aria-hidden="true" />
                  All users
                </span>
                <ArrowLeft className="h-3.5 w-3.5 rotate-180 text-ink-muted" aria-hidden="true" />
              </Link>
              <Link
                href="/dashboard/admin/verifications"
                className="flex items-center justify-between gap-3 rounded-xl border border-line bg-paper px-3.5 py-3 text-sm font-medium text-ink transition-colors hover:border-ink"
              >
                <span className="inline-flex items-center gap-2">
                  <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                  Verification queue
                </span>
                <ArrowLeft className="h-3.5 w-3.5 rotate-180 text-ink-muted" aria-hidden="true" />
              </Link>
              <Link
                href="/dashboard/admin/sellers"
                className="flex items-center justify-between gap-3 rounded-xl border border-line bg-paper px-3.5 py-3 text-sm font-medium text-ink transition-colors hover:border-ink"
              >
                <span className="inline-flex items-center gap-2">
                  <ClipboardList className="h-4 w-4" aria-hidden="true" />
                  Seller applications
                </span>
                <ArrowLeft className="h-3.5 w-3.5 rotate-180 text-ink-muted" aria-hidden="true" />
              </Link>
            </div>
          </Panel>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmStatus}
        onClose={() => {
          if (!statusBusy) setConfirmStatus(false);
        }}
        onConfirm={() => void changeStatus()}
        title={isBlocked ? "Unblock this account?" : "Block this account?"}
        description={
          isBlocked
            ? `${user.name || user.email} will be able to sign in and use PixelMart again.`
            : `${user.name || user.email} will be signed out and blocked from buying, selling, reviewing and downloading. You can unblock them at any time.`
        }
        confirmLabel={isBlocked ? "Unblock account" : "Block account"}
        variant={isBlocked ? "primary" : "danger"}
        loading={statusBusy}
      />
    </div>
  );
}
