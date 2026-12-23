"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { MessageSquareText, Star } from "lucide-react";
import type { Meta, Review, SellerReviewPayload } from "@/lib/types";
import { api, withQuery } from "@/lib/api";
import { formatDate, formatNumber } from "@/lib/format";
import { getErrorMessage } from "@/lib/utils";
import { DashboardHeading } from "@/components/dashboard/page-heading";
import { DashboardError, Panel } from "@/components/dashboard/feedback";
import { FilterBar } from "@/components/dashboard/table";
import { Avatar } from "@/components/shared/avatar";
import { Pagination } from "@/components/shared/pagination";
import { RatingStars } from "@/components/shared/rating-stars";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

const PAGE_LIMIT = 8;

const RATING_FILTERS = [
  { value: "", label: "All ratings" },
  { value: "5", label: "5 stars" },
  { value: "4", label: "4 stars" },
  { value: "3", label: "3 stars" },
  { value: "2", label: "2 stars" },
  { value: "1", label: "1 star" },
];

function ReviewsSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading reviews">
      {[0, 1, 2, 3].map((index) => (
        <div key={index} className="card-base space-y-3 p-5">
          <div className="flex items-center gap-3">
            <Skeleton className="h-10 w-10 rounded-full" />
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

export default function SellerReviewsPage() {
  const [productId, setProductId] = useState("");
  const [rating, setRating] = useState("");
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<Review[]>([]);
  const [products, setProducts] = useState<SellerReviewPayload["products"]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data, meta: responseMeta } = await api.get<SellerReviewPayload>(
        withQuery("/api/seller/reviews", {
          productId: productId || undefined,
          rating: rating || undefined,
          page,
          limit: PAGE_LIMIT,
        }),
      );
      setItems(Array.isArray(data?.items) ? data.items : []);
      setProducts(Array.isArray(data?.products) ? data.products : []);
      setMeta(responseMeta ?? null);
    } catch (err) {
      setError(getErrorMessage(err, "We could not load your reviews."));
    } finally {
      setLoading(false);
      setLoaded(true);
    }
  }, [productId, rating, page]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const totalReviews = products.reduce((sum, product) => sum + product.count, 0);
  const weightedSum = products.reduce((sum, product) => sum + product.avg * product.count, 0);
  const overallAverage = totalReviews > 0 ? weightedSum / totalReviews : 0;
  const hasFilters = Boolean(productId || rating);

  const clearFilters = () => {
    setProductId("");
    setRating("");
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <DashboardHeading
        title="Reviews"
        description="What verified buyers are saying about your products. Reviews are read-only here — reply to buyers from the product page or contact support if a review breaks the rules."
      />

      {/* Summary strip */}
      {totalReviews > 0 ? (
        <div className="card-base flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-ink/15 bg-butter text-ink">
              <Star className="h-6 w-6 fill-current" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-3xl font-bold leading-none tracking-tight text-ink">
                {overallAverage.toFixed(1)}
                <span className="ml-1 font-mono text-sm font-medium text-ink-muted">/ 5</span>
              </p>
              <div className="mt-1.5">
                <RatingStars rating={overallAverage} count={totalReviews} size="sm" />
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {products.slice(0, 3).map((product) => (
              <button
                key={product.productId}
                type="button"
                onClick={() => {
                  setProductId(product.productId);
                  setPage(1);
                }}
                className="inline-flex max-w-[220px] items-center gap-2 rounded-full border border-ink/15 bg-paper px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-ink"
              >
                <span className="truncate">{product.name}</span>
                <span className="shrink-0 font-mono text-[10px] font-semibold text-ink-muted">
                  {product.avg.toFixed(1)}★ · {product.count}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <FilterBar>
        <div className="w-full sm:w-64">
          <Select
            value={productId}
            onChange={(event) => {
              setProductId(event.target.value);
              setPage(1);
            }}
            aria-label="Filter reviews by product"
          >
            <option value="">All products</option>
            {products.map((product) => (
              <option key={product.productId} value={product.productId}>
                {product.name} ({product.count})
              </option>
            ))}
          </Select>
        </div>
        <div className="w-full sm:w-44">
          <Select
            value={rating}
            onChange={(event) => {
              setRating(event.target.value);
              setPage(1);
            }}
            aria-label="Filter reviews by rating"
          >
            {RATING_FILTERS.map((option) => (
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
              {hasFilters ? " match these filters" : " across your products"}
            </>
          ) : (
            "Loading reviews…"
          )}
        </p>
      </FilterBar>

      {error && items.length === 0 && !loading ? (
        <DashboardError
          title="We couldn't load your reviews"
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
              {hasFilters ? "Nothing matches these filters" : "Your first review is on its way"}
            </h3>
            <p className="mt-1.5 max-w-md text-sm leading-relaxed text-ink-muted">
              {hasFilters
                ? "Try a different product or rating filter to see more feedback."
                : "Only buyers who paid for one of your products can leave a review. Once they do, their rating and comment will show up here."}
            </p>
            {hasFilters ? (
              <Button variant="secondary" size="sm" className="mt-4" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : (
              <Link
                href="/dashboard/seller/products"
                className="mt-4 text-sm font-semibold text-primary underline-offset-4 hover:underline"
              >
                View my products
              </Link>
            )}
          </div>
        </Panel>
      ) : (
        <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
          <ul className="space-y-4">
            {items.map((review) => (
              <li key={review.id} className="card-base p-5">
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
                    <RatingStars rating={review.rating} size="sm" />
                    {review.productSlug ? (
                      <Link
                        href={`/products/${review.productSlug}`}
                        className="inline-flex max-w-[260px] items-center gap-1.5 truncate rounded-full border border-ink/15 bg-paper px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted transition-colors hover:border-ink hover:text-ink"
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
                <p className="mt-3.5 whitespace-pre-line text-[15px] leading-relaxed text-ink">
                  {review.comment || <span className="italic text-ink-muted">No comment was left with this rating.</span>}
                </p>
              </li>
            ))}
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
    </div>
  );
}
