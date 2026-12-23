import Link from "next/link";
import { ArrowUpRight, Quote } from "lucide-react";
import type { Review } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { Avatar } from "@/components/shared/avatar";
import { RatingStars } from "@/components/shared/rating-stars";
import { Reveal } from "@/components/shared/reveal";
import { SectionHeading } from "@/components/products/product-section";

/** Latest verified-buyer reviews from across the marketplace. */
export function ReviewsStrip({ reviews }: { reviews: Review[] }) {
  if (!reviews || reviews.length === 0) return null;
  const visible = reviews.slice(0, 6);

  return (
    <section className="border-y border-line bg-surface" aria-labelledby="home-reviews">
      <div className="container-page py-16 md:py-20">
        <Reveal>
          <SectionHeading
            eyebrow="Customer reviews"
            title="Receipts from real buyers."
            description="Only buyers with a paid order can leave a review — every quote below is tied to a purchase."
            href="/explore?sort=top_rated"
            linkLabel="Shop top-rated"
          />
        </Reveal>
        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((review, index) => (
            <Reveal key={review.id} delay={index * 0.05}>
              <figure className="flex h-full flex-col rounded-[14px] border border-line bg-paper/60 p-5 transition-colors hover:border-ink/30">
                <div className="flex items-center justify-between gap-3">
                  <RatingStars rating={review.rating} size="sm" />
                  <Quote className="h-4 w-4 text-ink/20" aria-hidden="true" />
                </div>
                <blockquote className="mt-3 line-clamp-4 text-[15px] leading-relaxed text-ink">“{review.comment}”</blockquote>
                <figcaption className="mt-auto flex items-center gap-3 border-t border-line pt-4 [margin-top:1.25rem]">
                  <Avatar name={review.buyer?.name} src={review.buyer?.image} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{review.buyer?.name || "PixelMart Buyer"}</p>
                    <p className="truncate font-mono text-[11px] text-ink-muted">{formatDate(review.createdAt)}</p>
                  </div>
                  {review.productSlug ? (
                    <Link
                      href={`/products/${review.productSlug}`}
                      className="inline-flex max-w-[45%] shrink-0 items-center gap-1 truncate rounded-full border border-ink/15 bg-surface px-2.5 py-1 text-xs font-medium text-ink transition-colors hover:border-ink hover:bg-lime"
                      title={review.productName}
                    >
                      <span className="truncate">{review.productName}</span>
                      <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                    </Link>
                  ) : null}
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export default ReviewsStrip;
