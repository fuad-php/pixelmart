"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  MessageSquareText,
  Pencil,
  PenLine,
  Star,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type { Meta, Review } from "@/lib/types";
import { ApiError, api, withQuery } from "@/lib/api";
import { formatDate, formatDateTime } from "@/lib/format";
import { cn, getErrorMessage } from "@/lib/utils";
import { DashboardHeading } from "@/components/dashboard/page-heading";
import { DashboardError, Panel, Thumb } from "@/components/dashboard/feedback";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/shared/pagination";
import { RatingStars } from "@/components/shared/rating-stars";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FieldError, Label, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Skeleton, TableSkeleton } from "@/components/ui/skeleton";

interface EligibleItem {
  productId: string;
  name: string;
  slug: string;
  thumbnail: string;
  orderId: string;
  orderNumber: string;
  paidAt: string;
}

const PAGE_LIMIT = 10;

const RATING_LABELS: Record<number, string> = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Great",
  5: "Outstanding",
};

function StarPicker({
  value,
  onChange,
  disabled = false,
  idPrefix,
}: {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  idPrefix: string;
}) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <div>
      <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Rating" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            id={`${idPrefix}-star-${star}`}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} star${star === 1 ? "" : "s"} — ${RATING_LABELS[star]}`}
            disabled={disabled}
            onMouseEnter={() => setHover(star)}
            onFocus={() => setHover(star)}
            onBlur={() => setHover(0)}
            onClick={() => onChange(star)}
            className={cn(
              "inline-flex h-11 w-11 items-center justify-center rounded-[10px] border transition-all disabled:opacity-50",
              star <= shown
                ? "border-ink bg-lime text-ink shadow-hard-sm"
                : "border-ink/20 bg-surface text-ink/25 hover:border-ink hover:text-warning",
            )}
          >
            <Star className={cn("h-5 w-5", star <= shown && "fill-current")} aria-hidden="true" />
          </button>
        ))}
        <span className="ml-2 font-mono text-xs font-semibold uppercase tracking-wider text-ink-muted" aria-live="polite">
          {shown > 0 ? `${shown}/5 · ${RATING_LABELS[shown]}` : "Pick a rating"}
        </span>
      </div>
    </div>
  );
}

export default function BuyerReviewsPage() {
  // ── Eligible (paid, not yet reviewed) ────────────────────────────────
  const [eligible, setEligible] = useState<EligibleItem[]>([]);
  const [eligibleLoading, setEligibleLoading] = useState(true);
  const [eligibleError, setEligibleError] = useState("");
  const [eligibleKey, setEligibleKey] = useState(0);

  // ── My reviews ───────────────────────────────────────────────────────
  const [reviews, setReviews] = useState<Review[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [page, setPage] = useState(1);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsLoaded, setReviewsLoaded] = useState(false);
  const [reviewsError, setReviewsError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // ── Create modal ─────────────────────────────────────────────────────
  const [createTarget, setCreateTarget] = useState<EligibleItem | null>(null);
  const [createRating, setCreateRating] = useState(0);
  const [createComment, setCreateComment] = useState("");
  const [createErrors, setCreateErrors] = useState<{ rating?: string; comment?: string }>({});
  const [creating, setCreating] = useState(false);

  // ── Edit modal ───────────────────────────────────────────────────────
  const [editTarget, setEditTarget] = useState<Review | null>(null);
  const [editRating, setEditRating] = useState(0);
  const [editComment, setEditComment] = useState("");
  const [editErrors, setEditErrors] = useState<{ rating?: string; comment?: string }>({});
  const [savingEdit, setSavingEdit] = useState(false);

  // ── Delete dialog ────────────────────────────────────────────────────
  const [deleteTarget, setDeleteTarget] = useState<Review | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadEligible = useCallback(async () => {
    setEligibleLoading(true);
    setEligibleError("");
    try {
      const { data } = await api.get<EligibleItem[]>("/api/reviews/eligible");
      setEligible(Array.isArray(data) ? data : []);
    } catch (err) {
      setEligibleError(getErrorMessage(err, "We could not load products awaiting review."));
    } finally {
      setEligibleLoading(false);
    }
  }, []);

  const loadReviews = useCallback(async () => {
    setReviewsLoading(true);
    setReviewsError("");
    try {
      const { data, meta: responseMeta } = await api.get<Review[]>(
        withQuery("/api/reviews/mine", { page, limit: PAGE_LIMIT }),
      );
      setReviews(Array.isArray(data) ? data : []);
      setMeta(responseMeta ?? null);
    } catch (err) {
      setReviewsError(getErrorMessage(err, "We could not load your reviews."));
    } finally {
      setReviewsLoading(false);
      setReviewsLoaded(true);
    }
  }, [page]);

  useEffect(() => {
    void loadEligible();
  }, [loadEligible, eligibleKey]);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews, reloadKey]);

  // ── Create ───────────────────────────────────────────────────────────
  const openCreate = (item: EligibleItem) => {
    setCreateTarget(item);
    setCreateRating(0);
    setCreateComment("");
    setCreateErrors({});
  };

  const submitCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!createTarget) return;
    const nextErrors: { rating?: string; comment?: string } = {};
    if (createRating < 1) nextErrors.rating = "Choose a star rating from 1 to 5.";
    const comment = createComment.trim();
    if (comment.length < 3) nextErrors.comment = "Please write at least a few words about the product.";
    else if (comment.length > 1200) nextErrors.comment = "Review must be 1200 characters or fewer.";
    setCreateErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setCreating(true);
    try {
      await api.post<Review>("/api/reviews", { productId: createTarget.productId, rating: createRating, comment });
      toast.success("Review published", { description: `Thanks for reviewing ${createTarget.name}!` });
      setEligible((previous) => previous.filter((item) => item.productId !== createTarget.productId));
      setCreateTarget(null);
      if (page !== 1) setPage(1);
      setReloadKey((value) => value + 1);
      setEligibleKey((value) => value + 1);
    } catch (err) {
      const message = getErrorMessage(err, "We could not publish your review.");
      if (err instanceof ApiError && err.code === "ALREADY_REVIEWED") {
        setCreateTarget(null);
        setEligibleKey((value) => value + 1);
        setReloadKey((value) => value + 1);
      }
      setCreateErrors({ comment: message });
      toast.error("Review not published", { description: message });
    } finally {
      setCreating(false);
    }
  };

  // ── Edit ─────────────────────────────────────────────────────────────
  const openEdit = (review: Review) => {
    setEditTarget(review);
    setEditRating(review.rating);
    setEditComment(review.comment);
    setEditErrors({});
  };

  const submitEdit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editTarget) return;
    const nextErrors: { rating?: string; comment?: string } = {};
    if (editRating < 1) nextErrors.rating = "Choose a star rating from 1 to 5.";
    const comment = editComment.trim();
    if (comment.length < 3) nextErrors.comment = "Please write at least a few words about the product.";
    else if (comment.length > 1200) nextErrors.comment = "Review must be 1200 characters or fewer.";
    setEditErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSavingEdit(true);
    try {
      const { data } = await api.patch<Review>(`/api/reviews/${editTarget.id}`, { rating: editRating, comment });
      setReviews((previous) =>
        previous.map((review) => (review.id === editTarget.id ? { ...review, ...data, product: review.product } : review)),
      );
      toast.success("Review updated", { description: "Your changes are live on the product page." });
      setEditTarget(null);
    } catch (err) {
      const message = getErrorMessage(err, "We could not update your review.");
      setEditErrors({ comment: message });
      toast.error("Review not updated", { description: message });
    } finally {
      setSavingEdit(false);
    }
  };

  // ── Delete ───────────────────────────────────────────────────────────
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/api/reviews/${deleteTarget.id}`);
      toast.success("Review deleted", { description: "The product's rating has been recalculated." });
      setDeleteTarget(null);
      if (reviews.length === 1 && page > 1) {
        setPage((value) => value - 1);
      } else {
        setReloadKey((value) => value + 1);
      }
      setEligibleKey((value) => value + 1);
    } catch (err) {
      toast.error("Review not deleted", { description: getErrorMessage(err) });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <DashboardHeading
        title="My reviews"
        description="Verified buyers can rate and review every product they've paid for. You can edit or delete your reviews at any time."
        actions={
          <Link
            href="/dashboard/buyer/purchases"
            className="inline-flex h-11 items-center gap-2 rounded-[10px] border border-ink/20 bg-surface px-4 text-sm font-medium text-ink transition-colors hover:border-ink hover:bg-lime"
          >
            My purchases
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        }
      />

      {/* Awaiting review */}
      <Panel
        title="Awaiting your review"
        description="Products you own that don't have a review from you yet."
        action={
          eligible.length > 0 ? (
            <span className="inline-flex items-center rounded-full border border-ink/20 bg-lime px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-ink">
              {eligible.length} to review
            </span>
          ) : null
        }
        bodyClassName="p-0"
      >
        {eligibleLoading && eligible.length === 0 ? (
          <ul className="divide-y divide-line">
            {[0, 1].map((index) => (
              <li key={index} className="flex items-center gap-4 px-5 py-4">
                <Skeleton className="h-14 w-16 rounded-[10px]" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
                <Skeleton className="h-9 w-32 rounded-[10px]" />
              </li>
            ))}
          </ul>
        ) : eligibleError ? (
          <div className="px-5 py-6">
            <DashboardError
              title="Couldn't load review invitations"
              message={eligibleError}
              onRetry={() => setEligibleKey((value) => value + 1)}
              retrying={eligibleLoading}
            />
          </div>
        ) : eligible.length === 0 ? (
          <div className="flex flex-col items-center px-5 py-9 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-success/30 bg-success/10 text-success">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-display text-base font-bold tracking-tight text-ink">You&apos;re all caught up</p>
            <p className="mt-1 max-w-md text-sm leading-relaxed text-ink-muted">
              Every product you own has a review from you. Buy something new and you&apos;ll be able to share your take
              here.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {eligible.map((item) => (
              <li key={item.productId} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-4">
                  <Thumb src={item.thumbnail} alt={item.name} className="h-14 w-16" />
                  <div className="min-w-0">
                    <Link
                      href={`/products/${item.slug}`}
                      className="font-display text-[16px] font-bold leading-snug tracking-tight text-ink transition-colors hover:text-primary"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      Order <span className="font-mono">{item.orderNumber}</span> · paid {formatDate(item.paidAt)}
                    </p>
                  </div>
                </div>
                <Button variant="primary" size="sm" onClick={() => openCreate(item)} className="shrink-0">
                  <PenLine className="h-4 w-4" aria-hidden="true" />
                  Write a review
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {/* My reviews */}
      <section aria-labelledby="my-reviews-heading" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="my-reviews-heading" className="font-display text-xl font-bold tracking-tight text-ink">
              Published reviews
            </h2>
            <p className="mt-0.5 text-sm text-ink-muted">
              {meta ? (
                <>
                  <span className="font-mono font-semibold text-ink">{meta.total}</span> review{meta.total === 1 ? "" : "s"} ·{" "}
                </>
              ) : null}
              visible on product pages
            </p>
          </div>
        </div>

        {reviewsError && reviews.length === 0 && !reviewsLoading ? (
          <DashboardError
            title="Couldn't load your reviews"
            message={reviewsError}
            onRetry={() => setReloadKey((value) => value + 1)}
            retrying={reviewsLoading}
          />
        ) : !reviewsLoaded ? (
          <TableSkeleton rows={3} />
        ) : reviews.length === 0 ? (
          <EmptyState
            icon={MessageSquareText}
            title="No reviews yet"
            description="Once you review a product you own, it will show up here so you can edit or delete it later."
          />
        ) : (
          <>
            <ul className={cn("space-y-4", reviewsLoading && "opacity-60 transition-opacity")}>
              {reviews.map((review) => {
                const edited = review.updatedAt && review.updatedAt !== review.createdAt;
                const productAvailable = !review.product || review.product.status === "approved";
                return (
                  <li key={review.id} className="card-base p-5">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                      <div className="flex min-w-0 flex-1 items-start gap-4">
                        <Thumb src={review.product?.thumbnail} alt={review.product?.name || review.productName} className="h-14 w-16" />
                        <div className="min-w-0">
                          {productAvailable ? (
                            <Link
                              href={`/products/${review.product?.slug || review.productSlug}`}
                              className="font-display text-[16px] font-bold leading-snug tracking-tight text-ink transition-colors hover:text-primary"
                            >
                              {review.product?.name || review.productName}
                            </Link>
                          ) : (
                            <span className="font-display text-[16px] font-bold leading-snug tracking-tight text-ink-muted">
                              {review.product?.name || review.productName}
                            </span>
                          )}
                          <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
                            <RatingStars rating={review.rating} size="md" showValue />
                            <span className="font-mono text-[11px] text-ink-muted">
                              {formatDateTime(review.createdAt)}
                              {edited ? " · edited" : ""}
                            </span>
                            {review.product && review.product.status !== "approved" ? (
                              <span className="rounded-full border border-ink/15 bg-paper px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                                Product unlisted
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-2.5 whitespace-pre-line text-[15px] leading-relaxed text-ink-muted">{review.comment}</p>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-stretch">
                        <Button variant="secondary" size="sm" onClick={() => openEdit(review)}>
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteTarget(review)}
                          className="text-ink-muted hover:text-danger"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Delete
                        </Button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
            <Pagination meta={meta} onPageChange={setPage} />
          </>
        )}
      </section>

      {/* Create modal */}
      <Modal
        open={Boolean(createTarget)}
        onClose={creating ? () => undefined : () => setCreateTarget(null)}
        title="Write a review"
        description={createTarget ? `Share your experience with ${createTarget.name}.` : undefined}
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setCreateTarget(null)} disabled={creating}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="create-review-form" loading={creating}>
              {!creating ? <MessageSquareText className="h-4 w-4" aria-hidden="true" /> : null}
              Publish review
            </Button>
          </>
        }
      >
        <form id="create-review-form" onSubmit={submitCreate} noValidate className="space-y-5">
          <div>
            <Label>Your rating</Label>
            <StarPicker value={createRating} onChange={(value) => {
              setCreateRating(value);
              if (createErrors.rating) setCreateErrors((previous) => ({ ...previous, rating: undefined }));
            }} disabled={creating} idPrefix="create" />
            <FieldError message={createErrors.rating} />
          </div>
          <div>
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="create-review-comment">Your review</Label>
              <span className="mb-1.5 font-mono text-[10px] text-ink-muted">{createComment.length}/1200</span>
            </div>
            <Textarea
              id="create-review-comment"
              name="comment"
              rows={5}
              placeholder="What did you build with it? How were the files, documentation and quality? Your review helps other buyers and the creator."
              value={createComment}
              onChange={(event) => {
                setCreateComment(event.target.value);
                if (createErrors.comment) setCreateErrors((previous) => ({ ...previous, comment: undefined }));
              }}
              maxLength={1200}
              disabled={creating}
              aria-invalid={createErrors.comment ? true : undefined}
            />
            <FieldError message={createErrors.comment} />
          </div>
          <p className="text-xs leading-relaxed text-ink-muted">
            Reviews are public and attributed to your PixelMart display name. Only verified buyers of this product can
            review it.
          </p>
        </form>
      </Modal>

      {/* Edit modal */}
      <Modal
        open={Boolean(editTarget)}
        onClose={savingEdit ? () => undefined : () => setEditTarget(null)}
        title="Edit your review"
        description={editTarget ? `Update your review for ${editTarget.product?.name || editTarget.productName}.` : undefined}
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditTarget(null)} disabled={savingEdit}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="edit-review-form" loading={savingEdit}>
              {!savingEdit ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : null}
              Save changes
            </Button>
          </>
        }
      >
        <form id="edit-review-form" onSubmit={submitEdit} noValidate className="space-y-5">
          <div>
            <Label>Your rating</Label>
            <StarPicker value={editRating} onChange={(value) => {
              setEditRating(value);
              if (editErrors.rating) setEditErrors((previous) => ({ ...previous, rating: undefined }));
            }} disabled={savingEdit} idPrefix="edit" />
            <FieldError message={editErrors.rating} />
          </div>
          <div>
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="edit-review-comment">Your review</Label>
              <span className="mb-1.5 font-mono text-[10px] text-ink-muted">{editComment.length}/1200</span>
            </div>
            <Textarea
              id="edit-review-comment"
              name="comment"
              rows={5}
              value={editComment}
              onChange={(event) => {
                setEditComment(event.target.value);
                if (editErrors.comment) setEditErrors((previous) => ({ ...previous, comment: undefined }));
              }}
              maxLength={1200}
              disabled={savingEdit}
              aria-invalid={editErrors.comment ? true : undefined}
            />
            <FieldError message={editErrors.comment} />
          </div>
        </form>
      </Modal>

      {/* Delete confirm */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
        title="Delete this review?"
        description={
          deleteTarget
            ? `Your review for ${deleteTarget.product?.name || deleteTarget.productName} will be removed from the product page and the rating will be recalculated. You can write a new review later since you own the product.`
            : ""
        }
        confirmLabel="Delete review"
        variant="danger"
        loading={deleting}
      />
    </div>
  );
}
