"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Phone,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import type { Meta, VerificationItem } from "@/lib/types";
import { ApiError, api, withQuery } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { cn, getErrorMessage } from "@/lib/utils";
import { DashboardHeading } from "@/components/dashboard/page-heading";
import { DashboardError, Panel } from "@/components/dashboard/feedback";
import { Pagination } from "@/components/shared/pagination";
import { Avatar } from "@/components/shared/avatar";
import { StatusBadge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FieldError, Label, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";

const PAGE_LIMIT = 8;

type TabStatus = "pending" | "approved" | "rejected";

const TABS: { value: TabStatus; label: string; blurb: string }[] = [
  { value: "pending", label: "Pending review", blurb: "Requests waiting for a decision" },
  { value: "approved", label: "Approved", blurb: "Verified sellers with the badge live" },
  { value: "rejected", label: "Rejected", blurb: "Requests that need updated documents" },
];

function VerificationsSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading verification requests">
      {[0, 1, 2].map((index) => (
        <div key={index} className="card-base space-y-4 p-5">
          <div className="flex items-center gap-3">
            <Skeleton className="h-11 w-11 rounded-full" />
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-56" />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-16 w-full rounded-xl" />
            <Skeleton className="h-16 w-full rounded-xl" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-9 w-28 rounded-[10px]" />
            <Skeleton className="h-9 w-24 rounded-[10px]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function AdminVerificationsPage() {
  const [tab, setTab] = useState<TabStatus>("pending");
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<VerificationItem[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [approveTarget, setApproveTarget] = useState<VerificationItem | null>(null);
  const [rejectTarget, setRejectTarget] = useState<VerificationItem | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data, meta: responseMeta } = await api.get<VerificationItem[]>(
        withQuery("/api/admin/verifications", { status: tab, page, limit: PAGE_LIMIT }),
      );
      setItems(Array.isArray(data) ? data : []);
      setMeta(responseMeta ?? null);
    } catch (err) {
      setError(getErrorMessage(err, "We could not load verification requests."));
    } finally {
      setLoading(false);
      setLoaded(true);
    }
  }, [tab, page]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const switchTab = (next: TabStatus) => {
    if (next === tab) return;
    setTab(next);
    setPage(1);
    setItems([]);
    setLoaded(false);
  };

  const afterDecision = () => {
    // The item no longer belongs to the active status tab, so refresh the list.
    if (items.length === 1 && page > 1) setPage((value) => value - 1);
    else setReloadKey((value) => value + 1);
  };

  const confirmApprove = async () => {
    if (!approveTarget) return;
    setBusy(true);
    try {
      await api.patch(`/api/admin/verifications/${approveTarget.userId}`, { action: "approve" });
      toast.success("Seller verified", {
        description: `${approveTarget.name || approveTarget.email} now has the verified badge on their storefront and products.`,
      });
      setApproveTarget(null);
      afterDecision();
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "";
      toast.error(code === "NO_PENDING_VERIFICATION" ? "Nothing to review" : "Could not approve verification", {
        description: getErrorMessage(err, "The verification request could not be approved."),
      });
      setApproveTarget(null);
      setReloadKey((value) => value + 1);
    } finally {
      setBusy(false);
    }
  };

  const openReject = (item: VerificationItem) => {
    setRejectTarget(item);
    setRejectReason("");
    setRejectError("");
  };

  const submitReject = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!rejectTarget) return;
    const reason = rejectReason.trim();
    if (reason.length < 3) {
      setRejectError("Give the seller a reason (at least 3 characters).");
      return;
    }
    if (reason.length > 400) {
      setRejectError("Reason must be 400 characters or fewer.");
      return;
    }
    setBusy(true);
    try {
      await api.patch(`/api/admin/verifications/${rejectTarget.userId}`, { action: "reject", reason });
      toast.success("Verification rejected", {
        description: `${rejectTarget.name || rejectTarget.email} can read your notes and resubmit an updated document.`,
      });
      setRejectTarget(null);
      afterDecision();
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "";
      if (code === "NO_PENDING_VERIFICATION") {
        toast.info("This seller has no pending verification request.");
        setRejectTarget(null);
        setReloadKey((value) => value + 1);
      } else {
        setRejectError(getErrorMessage(err, "The verification request could not be rejected."));
      }
    } finally {
      setBusy(false);
    }
  };

  const activeTab = TABS.find((item) => item.value === tab) || TABS[0];

  return (
    <div className="space-y-6">
      <DashboardHeading
        title="Seller verifications"
        description="Review the business documents sellers submit for the verified badge. Approving shows the badge on their storefront, product pages and reviews; rejecting sends your notes back so they can resubmit."
      />

      {/* Status tabs */}
      <div className="card-base flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between sm:pr-5">
        <div role="tablist" aria-label="Verification status" className="flex flex-wrap gap-1.5">
          {TABS.map((item) => {
            const active = item.value === tab;
            return (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => switchTab(item.value)}
                className={cn(
                  "inline-flex h-10 items-center gap-2 rounded-[10px] border px-4 text-sm font-semibold transition-colors",
                  active
                    ? "border-ink bg-ink text-paper"
                    : "border-transparent bg-transparent text-ink-muted hover:border-ink/20 hover:bg-paper hover:text-ink",
                )}
              >
                {item.value === "pending" ? (
                  <Clock className="h-4 w-4" aria-hidden="true" />
                ) : item.value === "approved" ? (
                  <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <XCircle className="h-4 w-4" aria-hidden="true" />
                )}
                {item.label}
                {active && meta ? (
                  <span
                    className={cn(
                      "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 font-mono text-[10px] font-bold",
                      tab === "pending" ? "bg-lime text-ink" : "bg-paper/20 text-paper",
                    )}
                  >
                    {meta.total}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
        <p className="px-2 text-xs leading-relaxed text-ink-muted sm:px-0 sm:text-right">{activeTab.blurb}</p>
      </div>

      {error && items.length === 0 && !loading ? (
        <DashboardError
          title="We couldn't load verification requests"
          message={error}
          onRetry={() => setReloadKey((value) => value + 1)}
          retrying={loading}
        />
      ) : !loaded ? (
        <VerificationsSkeleton />
      ) : items.length === 0 ? (
        <Panel title={tab === "pending" ? "No pending verifications" : `No ${activeTab.label.toLowerCase()} requests`} bodyClassName="p-0">
          <div className="flex flex-col items-center px-6 py-12 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-ink/15 bg-paper text-ink">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </span>
            <h3 className="mt-4 font-display text-lg font-bold tracking-tight text-ink">
              {tab === "pending" ? "The queue is clear" : "Nothing here right now"}
            </h3>
            <p className="mt-1.5 max-w-md text-sm leading-relaxed text-ink-muted">
              {tab === "pending"
                ? "No sellers are waiting for verification. New requests appear here as soon as they're submitted."
                : "Requests move between tabs automatically as you approve or reject them."}
            </p>
            {tab !== "pending" ? (
              <Button variant="secondary" size="sm" className="mt-4" onClick={() => switchTab("pending")}>
                View pending queue
              </Button>
            ) : null}
          </div>
        </Panel>
      ) : (
        <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
          <ul className="space-y-4">
            {items.map((item) => {
              const v = item.verification;
              const isPending = v.status === "pending";
              return (
                <li key={item.userId} className="card-base overflow-hidden">
                  <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 items-start gap-3.5">
                      <Avatar name={item.name || item.email} src={item.image} size="md" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-display text-lg font-bold leading-tight tracking-tight text-ink">
                            {item.storeName || item.name || "Seller"}
                          </h2>
                          <StatusBadge status={v.status} />
                          <StatusBadge status={item.role} />
                          {item.accountStatus === "blocked" ? <StatusBadge status="blocked" /> : null}
                        </div>
                        <p className="mt-0.5 text-sm text-ink">
                          {item.name || "Unnamed seller"}{" "}
                          <span className="font-mono text-xs text-ink-muted">· {item.email}</span>
                        </p>
                        <p className="mt-1 font-mono text-[11px] text-ink-muted">
                          {v.submittedAt ? `Submitted ${formatDateTime(v.submittedAt)}` : "Submission date unavailable"}
                          {v.reviewedAt ? ` · reviewed ${formatDateTime(v.reviewedAt)}` : ""}
                        </p>
                      </div>
                    </div>
                    <Link
                      href={`/dashboard/admin/users/${item.userId}`}
                      className={buttonVariants({ variant: "secondary", size: "sm" })}
                    >
                      View account
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>

                  <div className="grid gap-px border-t border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
                    <div className="bg-paper/60 px-5 py-4">
                      <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                        <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Legal name
                      </p>
                      <p className="mt-1.5 text-sm font-medium text-ink">{v.legalName || "—"}</p>
                    </div>
                    <div className="bg-paper/60 px-5 py-4">
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                        Business type
                      </p>
                      <p className="mt-1.5 text-sm font-medium text-ink">{v.businessType || "—"}</p>
                    </div>
                    <div className="bg-paper/60 px-5 py-4">
                      <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                        <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                        Contact phone
                      </p>
                      <p className="mt-1.5 font-mono text-sm text-ink">{v.contactPhone || "—"}</p>
                    </div>
                    <div className="bg-paper/60 px-5 py-4">
                      <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                        Document
                      </p>
                      {v.documentUrl ? (
                        <a
                          href={v.documentUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline"
                        >
                          Open document
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      ) : (
                        <p className="mt-1.5 text-sm text-ink-muted">Not provided</p>
                      )}
                    </div>
                  </div>

                  {v.status === "rejected" && v.rejectionReason ? (
                    <div className="border-t border-danger/20 bg-danger/[0.06] px-5 py-3 text-sm leading-relaxed text-ink">
                      <span className="font-semibold text-danger">Rejection reason: </span>
                      {v.rejectionReason}
                    </div>
                  ) : null}

                  {isPending ? (
                    <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-4">
                      <Button variant="secondary" size="sm" onClick={() => openReject(item)} disabled={busy}>
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                        Reject
                      </Button>
                      <Button variant="primary" size="sm" onClick={() => setApproveTarget(item)} disabled={busy}>
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Approve &amp; verify
                      </Button>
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

      {/* Approve confirm */}
      <ConfirmDialog
        open={Boolean(approveTarget)}
        onClose={() => {
          if (!busy) setApproveTarget(null);
        }}
        onConfirm={() => void confirmApprove()}
        title="Approve this seller verification?"
        description={
          approveTarget
            ? `${approveTarget.name || approveTarget.email} will get the verified badge on their storefront, product pages and reviews. Make sure you've opened and checked the submitted document first.`
            : ""
        }
        confirmLabel="Approve & verify"
        variant="primary"
        loading={busy}
      />

      {/* Reject modal */}
      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => {
          if (!busy) setRejectTarget(null);
        }}
        title="Reject this verification"
        description={
          rejectTarget
            ? `Tell ${rejectTarget.name || rejectTarget.email} what was wrong with the document. They'll see your notes and can resubmit.`
            : undefined
        }
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setRejectTarget(null)} disabled={busy}>
              Cancel
            </Button>
            <Button variant="danger" type="submit" form="reject-verification-form" loading={busy}>
              {!busy ? <XCircle className="h-4 w-4" aria-hidden="true" /> : null}
              Reject verification
            </Button>
          </>
        }
      >
        <form id="reject-verification-form" onSubmit={submitReject} noValidate className="space-y-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="verification-reject-reason">Reason for rejection</Label>
              <span className="mb-1.5 font-mono text-[10px] text-ink-muted">{rejectReason.trim().length}/400</span>
            </div>
            <Textarea
              id="verification-reject-reason"
              name="reason"
              rows={4}
              placeholder="e.g. The document link is private. Make it viewable by anyone with the link, or upload a clearer scan of your business registration."
              value={rejectReason}
              onChange={(event) => {
                setRejectReason(event.target.value);
                if (rejectError) setRejectError("");
              }}
              maxLength={400}
              disabled={busy}
              aria-invalid={rejectError ? true : undefined}
              autoFocus
            />
            <FieldError message={rejectError} />
            <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
              The seller sees this message on their verification page and can resubmit straight away.
            </p>
          </div>
        </form>
      </Modal>
    </div>
  );
}
