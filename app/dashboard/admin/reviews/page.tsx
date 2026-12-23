"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { MessageSquareText, Search, ShieldAlert, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { Meta, Review } from "@/lib/types";
import { ApiError, api, withQuery } from "@/lib/api";
import { formatDate, formatDateTime, formatNumber } from "@/lib/format";
import { cn, getErrorMessage } from "@/lib/utils";
import { DashboardHeading } from "@/components/dashboard/page-heading";
import { DashboardError, Panel } from "@/components/dashboard/feedback";
import { FilterBar } from "@/components/dashboard/table";
import { Pagination } from "@/components/shared/pagination";
import { Avatar } from "@/components/shared/avatar";
import { RatingStars } from "@/components/shared/rating-stars";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";

const PAGE_LIMIT = 8;

type ReviewStatusFilter = "" | "visible" | "removed";

const RATING_OPTIONS = [
  { value: "", label: "All ratings" },
  { value: "5", label: "5 stars" },
  { value: "4", label: "4 stars" },
  { value: "3", label: "3 stars" },
  { value: "2", label: "2 stars" },
  { value: "1", label: "1 star" },
];

const STATUS_OPTIONS: { value: ReviewStatusFilter; label: string }[] = [
  { value: "", label: "All reviews" },
  { value: "visible", label: "Visible" },
  { value: "removed", label: "Removed" },
];

function ReviewsSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading reviews">
      {[0, 1, 2, 3].map((index) => (
        <div key={index} className="card-base space-y-3 p-5">
          <div className="flex items-center gap-3">
            <Skeleton className="h-11 w-11 rounded-full" />
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-3 w-24" />
            </div>
          </div>
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      ))}
    </div>
  );
}

export default function AdminReviewsPage() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [rating, setRating] = useState("");
  const [status, setStatus] = useState<ReviewStatusFilter>("");
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<Review[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [removeTarget, setRemoveTarget] = useState<Review | null>(null);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");
  const [removeBusy, setRemoveBusy] = useState(false);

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
      const { data, meta: responseMeta } = await api.get<Review[]>(
        withQuery("/api/admin/reviews", {
          search: search || undefined,
          rating: rating || undefined,
          status: status || undefined,
          page,
          limit: PAGE_LIMIT,
        }),
      );
      setItems(Array.isArray(data) ? data : []);
      setMeta(responseMeta ?? null);
    } catch (err) {
      setError(getErrorMessage(err, "We could not load reviews."));
    } finally {
      setLoading(false);
      setLoaded(true);
    }
  }, [search, rating, status, page]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const hasFilters = Boolean(searchInput.trim() || rating || status);

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setRating("");
    setStatus("");
    setPage(1);
  };

  /** Applies the moderated review in place, or refreshes when it leaves the active filter. */
  const applyRemoval = (updated: Review) => {
    if (status === "visible") {
      if (items.length === 1 && page > 1) setPage((value) => value - 1);
      else setReloadKey((value) => value + 1);
      return;
    }
    setItems((previous) => previous.map((item) => (item.id === updated.id ? { ...item, ...updated } : item)));
  };

  const openRemove = (review: Review) => {
    setRemoveTarget(review);
    setReason("");
    setReasonError("");
  };

  const submitRemove = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!removeTarget) return;
    const trimmed = reason.trim();
    if (trimmed.length < 3) {
      setReasonError("Give a moderation reason (at least 3 characters).");
      return;
    }
    if (trimmed.length > 300) {
      setReasonError("Reason must be 300 characters or fewer.");
      return;
    }
    setRemoveBusy(true);
    try {
      const { data } = await api.delete<Review>(`/api/admin/reviews/${removeTarget.id}`, { reason: trimmed });
      applyRemoval(data);
      toast.success("Review removed", {
        description: `${removeTarget.productName} now shows only verified, visible reviews and its rating was recalculated.`,
      });
      setRemoveTarget(null);
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "";
      if (code === "REVIEW_ALREADY_REMOVED") {
        toast.info("This review has already been removed.");
        setRemoveTarget(null);
        setReloadKey((value) => value + 1);
      } else if (code === "REVIEW_NOT_FOUND") {
        toast.error("This review no longer exists.");
        setRemoveTarget(null);
        setReloadKey((value) => value + 1);
      } else {
        setReasonError(getErrorMessage(err, "The review could not be removed."));
      }
    } finally {
      setRemoveBusy(false);
    }
  };

  const activeStatusLabel = STATUS_OPTIONS.find((option) => option.value === status)?.label.toLowerCase();

  return (
    <div className="space-y-6">
      <DashboardHeading
        title="Reviews"
        description="Moderate buyer reviews across the marketplace. Removing a review hides it from the product page immediately and recalculates the product's average rating and review count — the buyer keeps their purchase and download access."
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
            placeholder="Search product, buyer or comment…"
            aria-label="Search reviews"
            className="pl-10"
          />
        </div>
        <div className="w-full sm:w-40">
          <Select
            value={rating}
            onChange={(event) => {
              setRating(event.target.value);
              setPage(1);
            }}
            aria-label="Filter reviews by rating"
          >
            {RATING_OPTIONS.map((option) => (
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
              setStatus(event.target.value as ReviewStatusFilter);
              setPage(1);
            }}
            aria-label="Filter reviews by moderation status"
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
              <span className="font-mono font-semibold text-ink">{formatNumber(meta.total)}</span> review
              {meta.total === 1 ? "" : "s"}
              {activeStatusLabel ? ` · ${activeStatusLabel}` : ""}
              {search ? ` · matching “${search}”` : ""}
            </>
          ) : (
            "Loading reviews…"
          )}
        </p>
      </FilterBar>

      {error && items.length === 0 && !loading ? (
        <DashboardError
          title="We couldn't load reviews"
          message={error}
          onRetry={() => setReloadKey((value) => value + 1)}
          retrying={loading}
        />
      ) : !loaded ? (
        <ReviewsSkeleton />
      ) : items.length === 0 ? (
        <Panel title={hasFilters ? "No matching reviews" : "No reviews yet"} bodyClassName="p-0">
          <div className="flex flex-col items-center px-6 py-12 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-ink/15 bg-paper text-ink">
              <MessageSquareText className="h-6 w-6" aria-hidden="true" />
            </span>
            <h3 className="mt-4 font-display text-lg font-bold tracking-tight text-ink">
              {hasFilters ? "Nothing matches these filters" : "No reviews have been posted yet"}
            </h3>
            <p className="mt-1.5 max-w-md text-sm leading-relaxed text-ink-muted">
              {hasFilters
                ? "Try a different rating, moderation status or search term."
                : "Only buyers who paid for a product can review it. New reviews will land here for moderation."}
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
            {items.map((review) => {
              const removed = Boolean(review.isRemoved);
              return (
                <li
                  key={review.id}
                  className={cn("card-base overflow-hidden", removed && "border-danger/25")}
                >
                  <div className="p-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar name={review.buyer?.name || "PixelMart buyer"} src={review.buyer?.image} size="md" />
                        <div className="min-w-0">
                          <p className="truncate font-display text-[15px] font-bold tracking-tight text-ink">
                            {review.buyer?.name || "PixelMart buyer"}
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] text-ink-muted">
                            {formatDate(review.createdAt)}
                            {review.updatedAt && review.updatedAt !== review.createdAt ? " · edited" : ""}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-col items-start gap-1.5 sm:items-end">
                        <div className="flex items-center gap-2">
                          <RatingStars rating={review.rating} size="sm" />
                          <StatusBadge status={removed ? "removed" : "visible"} />
                        </div>
                        {review.productSlug ? (
                          <Link
                            href={`/products/${review.productSlug}`}
                            className="inline-flex max-w-[260px] items-center gap-1.5 truncate rounded-full border border-ink/15 bg-paper px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted transition-colors hover:border-ink hover:text-ink"
                            title={`Open ${review.productName}`}
                          >
                            <span className="truncate">{review.productName}</span>
                          </Link>
                        ) : (
                          <span className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                            {review.productName}
                          </span>
                        )}
                      </div>
                    </div>
                    <p
                      className={cn(
                        "mt-3.5 whitespace-pre-line text-[15px] leading-relaxed",
                        removed ? "text-ink-muted" : "text-ink",
                      )}
                    >
                      {review.comment || (
                        <span className="italic text-ink-muted">No comment was left with this rating.</span>
                      )}
                    </p>
                  </div>

                  {removed ? (
                    <div className="flex items-start gap-2.5 border-t border-danger/20 bg-danger/[0.05] px-5 py-3 text-sm leading-relaxed text-ink">
                      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
                      <span>
                        <span className="font-semibold text-danger">Removed by admin: </span>
                        {review.removalReason || "No reason was recorded."}
                      </span>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-paper/50 px-5 py-3">
                      <p className="flex items-center gap-1.5 text-xs leading-relaxed text-ink-muted">
                        <Star className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Visible on the product page and counted in its rating.
                      </p>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openRemove(review)}
                        disabled={removeBusy}
                        className="text-ink-muted hover:text-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Remove review
                      </Button>
                    </div>
                  )}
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
        <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Removal is a soft delete: the review stays on file with your reason for audit purposes, but shoppers and
        sellers no longer see it and the product&apos;s rating average and count are recalculated immediately.
      </p>

      {/* ── Remove review modal ──────────────────────────────────────── */}
      <Modal
        open={Boolean(removeTarget)}
        onClose={() => {
          if (!removeBusy) setRemoveTarget(null);
        }}
        title="Remove this review"
        description={
          removeTarget
            ? `Tell the team why "${removeTarget.comment ? removeTarget.comment.slice(0, 60) + (removeTarget.comment.length > 60 ? "…" : "") : "this rating"}" on ${removeTarget.productName} is being removed. The buyer isn't notified automatically.`
            : undefined
        }
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setRemoveTarget(null)} disabled={removeBusy}>
              Cancel
            </Button>
            <Button variant="danger" type="submit" form="remove-review-form" loading={removeBusy}>
              {!removeBusy ? <Trash2 className="h-4 w-4" aria-hidden="true" /> : null}
              Remove review
            </Button>
          </>
        }
      >
        <form id="remove-review-form" onSubmit={submitRemove} noValidate className="space-y-4">
          {removeTarget ? (
            <div className="rounded-xl border border-line bg-paper/60 px-4 py-3">
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                  Review to remove
                </span>
                <RatingStars rating={removeTarget.rating} size="sm" />
              </div>
              <p className="mt-1.5 text-sm font-medium text-ink">{removeTarget.productName}</p>
              <p className="mt-0.5 font-mono text-[11px] text-ink-muted">
                {removeTarget.buyer?.name || "PixelMart buyer"} · {formatDateTime(removeTarget.createdAt)}
              </p>
              {removeTarget.comment ? (
                <p className="mt-2 line-clamp-3 whitespace-pre-line text-sm leading-relaxed text-ink-muted">
                  {removeTarget.comment}
                </p>
              ) : null}
            </div>
          ) : null}
          <div>
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="review-remove-reason">Moderation reason</Label>
              <span className="mb-1.5 font-mono text-[10px] text-ink-muted">{reason.trim().length}/300</span>
            </div>
            <Textarea
              id="review-remove-reason"
              name="reason"
              rows={4}
              placeholder="e.g. Contains abusive language and personal attacks unrelated to the product."
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                if (reasonError) setReasonError("");
              }}
              maxLength={300}
              disabled={removeBusy}
              aria-invalid={reasonError ? true : undefined}
              autoFocus
            />
            <FieldError message={reasonError} />
            <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
              Stored on the review as an internal moderation record (3–300 characters). The product&apos;s rating is
              recalculated automatically.
            </p>
          </div>
        </form>
      </Modal>
    </div>
  );
}
