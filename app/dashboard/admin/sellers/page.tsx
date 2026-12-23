"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  ExternalLink,
  Phone,
  Search,
  Store,
  UserCheck,
  UserX,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import type { ApplicationStatus, Meta, SellerApplication } from "@/lib/types";
import { ApiError, api, withQuery } from "@/lib/api";
import { formatDate, formatDateTime } from "@/lib/format";
import { getErrorMessage } from "@/lib/utils";
import { DashboardHeading } from "@/components/dashboard/page-heading";
import { DashboardError, Panel } from "@/components/dashboard/feedback";
import { FilterBar } from "@/components/dashboard/table";
import { Pagination } from "@/components/shared/pagination";
import { Avatar } from "@/components/shared/avatar";
import { StatusBadge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FieldError, Input, Label, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";

const PAGE_LIMIT = 8;

const STATUS_OPTIONS: { value: "" | ApplicationStatus; label: string }[] = [
  { value: "", label: "All applications" },
  { value: "pending", label: "Pending review" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

function ApplicationsSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading seller applications">
      {[0, 1, 2].map((index) => (
        <div key={index} className="card-base space-y-4 p-5">
          <div className="flex items-center gap-3">
            <Skeleton className="h-11 w-11 rounded-full" />
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-56" />
            </div>
          </div>
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
          <div className="flex gap-2">
            <Skeleton className="h-9 w-28 rounded-[10px]" />
            <Skeleton className="h-9 w-24 rounded-[10px]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function AdminSellerApplicationsPage() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"" | ApplicationStatus>("");
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<SellerApplication[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [approveTarget, setApproveTarget] = useState<SellerApplication | null>(null);
  const [rejectTarget, setRejectTarget] = useState<SellerApplication | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState("");
  const [busy, setBusy] = useState(false);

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
      const { data, meta: responseMeta } = await api.get<SellerApplication[]>(
        withQuery("/api/admin/seller-applications", {
          status: status || undefined,
          search: search || undefined,
          page,
          limit: PAGE_LIMIT,
        }),
      );
      setItems(Array.isArray(data) ? data : []);
      setMeta(responseMeta ?? null);
    } catch (err) {
      setError(getErrorMessage(err, "We could not load seller applications."));
    } finally {
      setLoading(false);
      setLoaded(true);
    }
  }, [status, search, page]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const hasFilters = Boolean(status || searchInput.trim());

  const clearFilters = () => {
    setStatus("");
    setSearchInput("");
    setSearch("");
    setPage(1);
  };

  const afterDecision = (updated: SellerApplication) => {
    // If a status filter is active and the reviewed item no longer belongs to it, refresh the page.
    if (status && status !== updated.status) {
      if (items.length === 1 && page > 1) setPage((value) => value - 1);
      else setReloadKey((value) => value + 1);
    } else {
      setItems((previous) => previous.map((item) => (item.id === updated.id ? { ...item, ...updated } : item)));
    }
  };

  const confirmApprove = async () => {
    if (!approveTarget) return;
    setBusy(true);
    try {
      const { data } = await api.patch<SellerApplication>(`/api/admin/seller-applications/${approveTarget.id}`, {
        action: "approve",
      });
      afterDecision(data);
      toast.success("Application approved", {
        description: `${approveTarget.userName || approveTarget.userEmail} is now a seller and can publish products.`,
      });
      setApproveTarget(null);
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "";
      toast.error(code === "APPLICATION_ALREADY_REVIEWED" ? "Already reviewed" : "Could not approve application", {
        description: getErrorMessage(err, "The application could not be approved."),
      });
      setApproveTarget(null);
      setReloadKey((value) => value + 1);
    } finally {
      setBusy(false);
    }
  };

  const openReject = (application: SellerApplication) => {
    setRejectTarget(application);
    setRejectReason("");
    setRejectError("");
  };

  const submitReject = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!rejectTarget) return;
    const reason = rejectReason.trim();
    if (reason.length < 3) {
      setRejectError("Give the applicant a reason (at least 3 characters).");
      return;
    }
    if (reason.length > 500) {
      setRejectError("Reason must be 500 characters or fewer.");
      return;
    }
    setBusy(true);
    try {
      const { data } = await api.patch<SellerApplication>(`/api/admin/seller-applications/${rejectTarget.id}`, {
        action: "reject",
        reason,
      });
      afterDecision(data);
      toast.success("Application rejected", {
        description: `${rejectTarget.userName || rejectTarget.userEmail} can read your notes and apply again.`,
      });
      setRejectTarget(null);
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "";
      if (code === "APPLICATION_ALREADY_REVIEWED") {
        toast.info("This application has already been reviewed.");
        setRejectTarget(null);
        setReloadKey((value) => value + 1);
      } else {
        setRejectError(getErrorMessage(err, "The application could not be rejected."));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <DashboardHeading
        title="Seller applications"
        description="Buyers apply to become sellers. Approving an application is the only way an account is promoted to the seller role — check the store details before you decide."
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
            placeholder="Search store, name or email…"
            aria-label="Search seller applications"
            className="pl-10"
          />
        </div>
        <div className="w-full sm:w-48">
          <Select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as "" | ApplicationStatus);
              setPage(1);
            }}
            aria-label="Filter applications by status"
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
              <span className="font-mono font-semibold text-ink">{meta.total}</span> application
              {meta.total === 1 ? "" : "s"}
              {status ? ` · ${STATUS_OPTIONS.find((option) => option.value === status)?.label.toLowerCase()}` : ""}
            </>
          ) : (
            "Loading applications…"
          )}
        </p>
      </FilterBar>

      {error && items.length === 0 && !loading ? (
        <DashboardError
          title="We couldn't load seller applications"
          message={error}
          onRetry={() => setReloadKey((value) => value + 1)}
          retrying={loading}
        />
      ) : !loaded ? (
        <ApplicationsSkeleton />
      ) : items.length === 0 ? (
        <Panel title={hasFilters ? "No matching applications" : "No applications yet"} bodyClassName="p-0">
          <div className="flex flex-col items-center px-6 py-12 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-ink/15 bg-paper text-ink">
              <ClipboardList className="h-6 w-6" aria-hidden="true" />
            </span>
            <h3 className="mt-4 font-display text-lg font-bold tracking-tight text-ink">
              {hasFilters ? "Nothing matches these filters" : "No one has applied yet"}
            </h3>
            <p className="mt-1.5 max-w-md text-sm leading-relaxed text-ink-muted">
              {hasFilters
                ? "Try a different status or search term to see more applications."
                : "When a buyer applies to become a seller from the Become a Seller page, their application lands here for review."}
            </p>
            {hasFilters ? (
              <Button variant="secondary" size="sm" className="mt-4" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : null}
          </div>
        </Panel>
      ) : (
        <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
          <ul className="space-y-4">
            {items.map((application) => {
              const isPending = application.status === "pending";
              return (
                <li key={application.id} className="card-base overflow-hidden">
                  <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 items-start gap-3.5">
                      <Avatar
                        name={application.userName || application.userEmail}
                        src={application.userImage}
                        size="md"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-display text-lg font-bold leading-tight tracking-tight text-ink">
                            {application.storeName}
                          </h2>
                          <StatusBadge status={application.status} />
                        </div>
                        <p className="mt-0.5 text-sm text-ink">
                          {application.userName || "Unnamed applicant"}{" "}
                          <span className="font-mono text-xs text-ink-muted">· {application.userEmail}</span>
                        </p>
                        <p className="mt-1 font-mono text-[11px] text-ink-muted">
                          Applied {formatDate(application.createdAt)}
                          {application.reviewedAt ? ` · reviewed ${formatDateTime(application.reviewedAt)}` : ""}
                        </p>
                      </div>
                    </div>
                    <Link
                      href={`/dashboard/admin/users/${application.userId}`}
                      className={buttonVariants({ variant: "secondary", size: "sm" })}
                    >
                      View account
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>

                  <div className="grid gap-5 border-t border-line bg-paper/40 px-5 py-5 lg:grid-cols-2">
                    <div>
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                        Store description
                      </p>
                      <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-ink">
                        {application.storeDescription || "—"}
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                        Experience &amp; why they want to sell
                      </p>
                      <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-ink">
                        {application.experience || "—"}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 border-t border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-ink-muted">
                      {application.portfolioUrl ? (
                        <a
                          href={application.portfolioUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 font-medium text-primary underline-offset-4 hover:underline"
                        >
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          {application.portfolioUrl.replace(/^https?:\/\//, "").slice(0, 40)}
                        </a>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs">
                          <Store className="h-3.5 w-3.5" aria-hidden="true" />
                          No portfolio link
                        </span>
                      )}
                      {application.contactPhone ? (
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs">
                          <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                          {application.contactPhone}
                        </span>
                      ) : null}
                    </div>

                    {isPending ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <Button variant="secondary" size="sm" onClick={() => openReject(application)} disabled={busy}>
                          <XCircle className="h-4 w-4" aria-hidden="true" />
                          Reject
                        </Button>
                        <Button variant="primary" size="sm" onClick={() => setApproveTarget(application)} disabled={busy}>
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          Approve as seller
                        </Button>
                      </div>
                    ) : application.status === "approved" ? (
                      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-success">
                        <UserCheck className="h-4 w-4" aria-hidden="true" />
                        Promoted to seller
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-danger">
                        <UserX className="h-4 w-4" aria-hidden="true" />
                        Rejected
                      </span>
                    )}
                  </div>

                  {application.status === "rejected" && application.rejectionReason ? (
                    <div className="border-t border-danger/20 bg-danger/[0.06] px-5 py-3 text-sm leading-relaxed text-ink">
                      <span className="font-semibold text-danger">Rejection reason: </span>
                      {application.rejectionReason}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>

          {meta && meta.totalPages > 1 ? (
            <div className="mt-6 flex flex-col items-center gap-2">
              <Pagination meta={meta} onPageChange={setPage} />
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                Page {meta.page} of {meta.totalPages}
              </p>
            </div>
          ) : null}
        </div>
      )}

      <p className="flex items-start gap-2 px-1 text-xs leading-relaxed text-ink-muted">
        <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Approving an application promotes the buyer to the seller role immediately and copies the store details onto
        their account. Rejected applicants can update their answers and re-apply.
      </p>

      {/* Approve confirm */}
      <ConfirmDialog
        open={Boolean(approveTarget)}
        onClose={() => {
          if (!busy) setApproveTarget(null);
        }}
        onConfirm={() => void confirmApprove()}
        title="Approve this seller application?"
        description={
          approveTarget
            ? `${approveTarget.userName || approveTarget.userEmail} will be promoted from buyer to seller and can start submitting products for review under "${approveTarget.storeName}".`
            : ""
        }
        confirmLabel="Approve as seller"
        variant="primary"
        loading={busy}
      />

      {/* Reject modal */}
      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => {
          if (!busy) setRejectTarget(null);
        }}
        title="Reject this application"
        description={
          rejectTarget
            ? `Tell ${rejectTarget.userName || rejectTarget.userEmail} what needs to change. They'll see your notes and can re-apply.`
            : undefined
        }
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setRejectTarget(null)} disabled={busy}>
              Cancel
            </Button>
            <Button variant="danger" type="submit" form="reject-application-form" loading={busy}>
              {!busy ? <XCircle className="h-4 w-4" aria-hidden="true" /> : null}
              Reject application
            </Button>
          </>
        }
      >
        <form id="reject-application-form" onSubmit={submitReject} noValidate className="space-y-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="application-reject-reason">Reason for rejection</Label>
              <span className="mb-1.5 font-mono text-[10px] text-ink-muted">{rejectReason.trim().length}/500</span>
            </div>
            <Textarea
              id="application-reject-reason"
              name="reason"
              rows={4}
              placeholder="e.g. The portfolio link doesn't open, and the store description doesn't explain what you'll sell. Please add 2–3 sample products and re-apply."
              value={rejectReason}
              onChange={(event) => {
                setRejectReason(event.target.value);
                if (rejectError) setRejectError("");
              }}
              maxLength={500}
              disabled={busy}
              aria-invalid={rejectError ? true : undefined}
              autoFocus
            />
            <FieldError message={rejectError} />
            <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
              Be specific and constructive — this message is shown directly to the applicant.
            </p>
          </div>
        </form>
      </Modal>
    </div>
  );
}
