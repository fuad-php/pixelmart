"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { MessageSquareText, Pencil, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { Meta, Review, ReviewSummary } from "@/lib/types";
import { api, withQuery } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { formatDate } from "@/lib/format";
import { cn, fieldErrorsFrom, getErrorMessage } from "@/lib/utils";
import { Avatar } from "@/components/shared/avatar";
import { RatingStars } from "@/components/shared/rating-stars";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { FieldError } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Skeleton } from "@/components/ui/skeleton";

const EMPTY_SUMMARY: ReviewSummary = { average: 0, count: 0, distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } };

function StarInput({
  value,
  onChange,
  disabled,
}: {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}) {
  const [hovered, setHovered] = useState(0);
  const shown = hovered || value;
  return (
    <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={`${star} star${star === 1 ? "" : "s"}`}
          disabled={disabled}
          onMouseEnter={() => setHovered(star)}
          onMouseLeave={() => setHovered(0)}
          onClick={() => onChange(star)}
          className="rounded-md p-0.5 transition-transform hover:scale-110 disabled:opacity-50"
        >
          <Star
            className={cn(
              "h-6 w-6 transition-colors",
              star <= shown ? "fill-warning text-warning" : "fill-transparent text-ink/25",
            )}
            aria-hidden="true"
          />
        </button>
      ))}
      <span className="ml-2 font-mono text-xs font-semibold text-ink-muted">{shown > 0 ? `${shown}/5` : "Pick a rating"}</span>
    </div>
  );
}

export interface ProductReviewsProps {
  productId: string;
  productSlug: string;
  purchased: boolean;
  /** Called whenever the rating summary changes (so the buy box can stay in sync). */
  onSummary?: (summary: ReviewSummary) => void;
}

/** Reviews list + rating histogram + verified-buyer review form (create / edit / delete). */
export function ProductReviews({ productId, productSlug, purchased, onSummary }: ProductReviewsProps) {
  const { data: session, isPending } = useSession();
  const role = (session?.user as { role?: string | null } | undefined)?.role;
  const isBuyer = Boolean(session?.user) && role === "buyer";

  const [items, setItems] = useState<Review[]>([]);
  const [summary, setSummary] = useState<ReviewSummary>(EMPTY_SUMMARY);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  const [myReview, setMyReview] = useState<Review | null>(null);
  const [mineLoaded, setMineLoaded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [formError, setFormError] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const applySummary = useCallback(
    (next: ReviewSummary) => {
      setSummary(next);
      onSummary?.(next);
    },
    [onSummary],
  );

  const loadPage = useCallback(
    async (page: number, append: boolean) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError("");
      try {
        const { data, meta: responseMeta } = await api.get<{ items: Review[]; summary: ReviewSummary }>(
          withQuery(`/api/products/${encodeURIComponent(productSlug)}/reviews`, { page, limit: 5 }),
          { auth: "none" },
        );
        setItems((previous) => (append ? [...previous, ...data.items] : data.items));
        setMeta(responseMeta ?? null);
        applySummary(data.summary || EMPTY_SUMMARY);
      } catch (err) {
        setError(getErrorMessage(err, "We could not load reviews right now."));
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [applySummary, productSlug],
  );

  useEffect(() => {
    void loadPage(1, false);
  }, [loadPage]);

  // Load the buyer's own review for this product (if any) to enable edit/delete.
  useEffect(() => {
    if (isPending) return;
    if (!isBuyer) {
      setMyReview(null);
      setMineLoaded(true);
      return;
    }
    let active = true;
    setMineLoaded(false);
    api
      .get<Review[]>("/api/reviews/mine?limit=50")
      .then(({ data }) => {
        if (!active) return;
        const found = (data || []).find((review) => review.productId === productId) || null;
        setMyReview(found);
      })
      .catch(() => {
        if (active) setMyReview(null);
      })
      .finally(() => {
        if (active) setMineLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [isPending, isBuyer, productId]);

  const resetForm = () => {
    setEditing(false);
    setRating(0);
    setComment("");
    setFormError("");
    setFieldError("");
  };

  const startEdit = () => {
    if (!myReview) return;
    setEditing(true);
    setRating(myReview.rating);
    setComment(myReview.comment);
    setFormError("");
    setFieldError("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");
    setFieldError("");
    if (rating < 1 || rating > 5) {
      setFieldError("Choose a rating from 1 to 5 stars.");
      return;
    }
    const trimmed = comment.trim();
    if (trimmed.length < 3) {
      setFieldError("Please write a short review (at least 3 characters).");
      return;
    }
    setSaving(true);
    try {
      if (editing && myReview) {
        const { data } = await api.patch<Review>(`/api/reviews/${myReview.id}`, { rating, comment: trimmed });
        setMyReview(data);
        toast.success("Review updated", { description: "Your changes are live." });
      } else {
        const { data } = await api.post<Review>("/api/reviews", { productId, rating, comment: trimmed });
        setMyReview(data);
        toast.success("Thanks for your review!", { description: "It is now live on this product." });
      }
      resetForm();
      await loadPage(1, false);
    } catch (err) {
      const fields = fieldErrorsFrom(err);
      const message = fields.rating || fields.comment || fields.productId || getErrorMessage(err, "We could not save your review.");
      setFormError(message);
      toast.error("Review not saved", { description: message });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!myReview) return;
    setDeleting(true);
    try {
      await api.delete(`/api/reviews/${myReview.id}`);
      setMyReview(null);
      resetForm();
      setConfirmDelete(false);
      toast.success("Review deleted");
      await loadPage(1, false);
    } catch (err) {
      toast.error("Could not delete review", { description: getErrorMessage(err) });
    } finally {
      setDeleting(false);
    }
  };

  const total = summary.count || 0;

  return (
    <section id="reviews" className="scroll-mt-24" aria-labelledby="reviews-heading">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow flex items-center gap-2 text-primary">
            <span className="inline-flex gap-0.5" aria-hidden="true">
              <span className="h-2 w-2 bg-ink" />
              <span className="h-2 w-2 bg-lime" />
            </span>
            Verified reviews
          </p>
          <h2 id="reviews-heading" className="display-3 mt-2 text-ink">
            What buyers say
          </h2>
        </div>
        <p className="max-w-sm text-sm leading-relaxed text-ink-muted">
          Reviews come only from buyers with a paid order for this product. Creators and admins cannot review.
        </p>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        {/* Rating summary */}
        <div className="card-base flex flex-col gap-6 p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="flex shrink-0 flex-col items-center justify-center rounded-xl border border-line bg-paper px-6 py-5 text-center sm:min-w-[168px]">
            <p className="font-display text-5xl font-bold leading-none tracking-tight text-ink">
              {total > 0 ? Number(summary.average).toFixed(1) : "—"}
            </p>
            <div className="mt-2">
              <RatingStars rating={summary.average} size="md" />
            </div>
            <p className="mt-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
              {total} review{total === 1 ? "" : "s"}
            </p>
          </div>
          <ul className="min-w-0 flex-1 space-y-2" aria-label="Rating distribution">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = Number(summary.distribution?.[String(star)] || 0);
              const width = total > 0 ? Math.round((count / total) * 100) : 0;
              return (
                <li key={star} className="flex items-center gap-3 text-xs">
                  <span className="w-8 shrink-0 font-mono font-semibold text-ink-muted">{star}★</span>
                  <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-ink/[0.08]">
                    <span
                      className="block h-full rounded-full bg-warning transition-[width] duration-500"
                      style={{ width: `${width}%` }}
                    />
                  </span>
                  <span className="w-8 shrink-0 text-right font-mono text-ink-muted">{count}</span>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Review form / own review */}
        <div className="card-base p-5 sm:p-6">
          {isPending || (isBuyer && !mineLoaded) ? (
            <div className="space-y-3" aria-busy="true">
              <Skeleton className="h-5 w-36" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-10 w-28" />
            </div>
          ) : myReview && !editing ? (
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">Your review</p>
              <div className="mt-2">
                <RatingStars rating={myReview.rating} size="md" showValue />
              </div>
              <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-ink">{myReview.comment}</p>
              <p className="mt-2 font-mono text-[11px] text-ink-muted">
                {formatDate(myReview.createdAt)}
                {myReview.updatedAt && myReview.updatedAt !== myReview.createdAt ? " · edited" : ""}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button variant="secondary" size="sm" onClick={startEdit}>
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit
                </Button>
                <Button variant="ghost" size="sm" className="text-danger hover:bg-danger/10" onClick={() => setConfirmDelete(true)}>
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Delete
                </Button>
              </div>
            </div>
          ) : isBuyer && purchased && (editing || !myReview) ? (
            <form onSubmit={handleSubmit} noValidate>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">
                {editing ? "Edit your review" : "Write a review"}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                {editing
                  ? "Update your rating or comment — changes appear immediately."
                  : "You own this product, so your review counts as a verified purchase."}
              </p>
              <div className="mt-3">
                <StarInput value={rating} onChange={setRating} disabled={saving} />
              </div>
              <label htmlFor="review-comment" className="sr-only">
                Your review
              </label>
              <Textarea
                id="review-comment"
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                rows={4}
                maxLength={1200}
                placeholder="What did you build with it? What worked well?"
                className="mt-3"
                disabled={saving}
                aria-invalid={fieldError ? true : undefined}
              />
              <div className="mt-1 flex items-center justify-between gap-2">
                <FieldError message={fieldError || formError} />
                <span className="ml-auto shrink-0 font-mono text-[10px] text-ink-muted">{comment.length}/1200</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button type="submit" variant="primary" size="sm" loading={saving}>
                  {editing ? "Save changes" : "Publish review"}
                </Button>
                {editing ? (
                  <Button type="button" variant="ghost" size="sm" onClick={resetForm} disabled={saving}>
                    Cancel
                  </Button>
                ) : null}
              </div>
            </form>
          ) : (
            <div>
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-ink/15 bg-paper">
                <MessageSquareText className="h-[18px] w-[18px] text-ink-muted" aria-hidden="true" />
              </span>
              <p className="mt-3 font-display text-base font-bold tracking-tight text-ink">
                {isBuyer ? "Buy this product to review it" : "Reviews are for verified buyers"}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                {isBuyer
                  ? "Once you complete a paid order, a review form unlocks here and in your buyer dashboard."
                  : !session?.user
                    ? "Sign in with a buyer account you have purchased with to leave a review."
                    : "Seller and admin accounts cannot post product reviews."}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Review list */}
      <div className="mt-8">
        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2" aria-busy="true">
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className="card-base space-y-3 p-5">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-9 w-9 rounded-full" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                </div>
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-4/5" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="card-base p-6 text-center">
            <p className="text-sm text-ink-muted">{error}</p>
            <Button variant="secondary" size="sm" className="mt-3" onClick={() => void loadPage(1, false)}>
              Try again
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-[14px] border border-dashed border-ink/20 bg-surface/60 px-6 py-10 text-center">
            <p className="font-display text-lg font-bold tracking-tight text-ink">No reviews yet</p>
            <p className="mt-1 text-sm text-ink-muted">Be the first verified buyer to share how you used this product.</p>
          </div>
        ) : (
          <>
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {items.map((review) => (
                <li key={review.id} className="card-base flex h-full flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar name={review.buyer?.name} src={review.buyer?.image} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">{review.buyer?.name || "PixelMart Buyer"}</p>
                        <p className="font-mono text-[11px] text-ink-muted">{formatDate(review.createdAt)}</p>
                      </div>
                    </div>
                    {myReview?.id === review.id ? (
                      <span className="shrink-0 rounded-full border border-ink/15 bg-lime px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-ink">
                        You
                      </span>
                    ) : (
                      <span className="shrink-0 rounded-full border border-success/25 bg-success/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-success">
                        Verified buyer
                      </span>
                    )}
                  </div>
                  <div className="mt-3">
                    <RatingStars rating={review.rating} size="sm" />
                  </div>
                  <p className="mt-2.5 whitespace-pre-line text-[15px] leading-relaxed text-ink">{review.comment}</p>
                </li>
              ))}
            </ul>
            {meta && meta.hasNext ? (
              <div className="mt-6 flex justify-center">
                <Button
                  variant="secondary"
                  size="md"
                  loading={loadingMore}
                  onClick={() => void loadPage(meta.page + 1, true)}
                >
                  Show more reviews
                </Button>
              </div>
            ) : null}
          </>
        )}
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => void handleDelete()}
        title="Delete your review?"
        description="This removes your rating and comment from the product and recalculates its average score. This cannot be undone."
        confirmLabel="Delete review"
        variant="danger"
        loading={deleting}
      />
    </section>
  );
}

export default ProductReviews;
