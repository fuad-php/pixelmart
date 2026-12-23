import Link from "next/link";
import { ArrowUpRight, Package, Star } from "lucide-react";
import type { Creator } from "@/lib/types";
import { formatNumber } from "@/lib/format";
import { Avatar } from "@/components/shared/avatar";
import { VerifiedBadge } from "@/components/shared/verified-badge";
import { Reveal } from "@/components/shared/reveal";
import { SectionHeading } from "@/components/products/product-section";

/** Featured creators (top sellers by published catalog size). */
export function CreatorsStrip({ creators }: { creators: Creator[] }) {
  if (!creators || creators.length === 0) return null;

  return (
    <section className="container-page py-16 md:py-20" aria-labelledby="home-creators">
      <Reveal>
        <SectionHeading
          eyebrow="Featured creators"
          title="Built by people who ship."
          description="Independent designers and developers with a public track record of sales and ratings."
          href="/explore"
          linkLabel="See their work"
        />
      </Reveal>
      <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {creators.slice(0, 4).map((creator, index) => {
          const displayName = creator.displayName || creator.storeName || creator.name || "PixelMart Creator";
          return (
            <Reveal key={creator.id} delay={index * 0.05}>
              <Link
                href={`/creators/${creator.id}`}
                className="card-base card-interactive group flex h-full flex-col p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <Avatar name={displayName} src={creator.image} size="lg" />
                  {creator.verified ? <VerifiedBadge /> : null}
                </div>
                <h3 className="mt-4 font-display text-[18px] font-bold leading-tight tracking-tight text-ink group-hover:text-primary">
                  {displayName}
                </h3>
                {creator.name && creator.name !== displayName ? (
                  <p className="mt-0.5 text-xs text-ink-muted">by {creator.name}</p>
                ) : null}
                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink-muted">
                  {creator.bio || creator.description || "Digital products crafted for launch day."}
                </p>
                <dl className="mt-auto grid grid-cols-2 gap-2 border-t border-line pt-4 text-sm">
                  <div>
                    <dt className="flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                      <Package className="h-3 w-3" aria-hidden="true" />
                      Products
                    </dt>
                    <dd className="mt-0.5 font-display text-lg font-bold leading-none text-ink">
                      {formatNumber(creator.publishedCount || 0)}
                    </dd>
                  </div>
                  <div>
                    <dt className="flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                      <Star className="h-3 w-3" aria-hidden="true" />
                      Rating
                    </dt>
                    <dd className="mt-0.5 font-display text-lg font-bold leading-none text-ink">
                      {creator.avgRating ? Number(creator.avgRating).toFixed(1) : "New"}
                    </dd>
                  </div>
                </dl>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                  Visit storefront
                  <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                </span>
              </Link>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}

export default CreatorsStrip;
