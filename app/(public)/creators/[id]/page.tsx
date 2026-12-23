"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, CalendarDays, Package, RefreshCw, SearchX, Star, Store, TriangleAlert } from "lucide-react";
import type { Creator, Meta, Product } from "@/lib/types";
import { ApiError, api, withQuery } from "@/lib/api";
import { formatDate, formatNumber } from "@/lib/format";
import { getErrorMessage } from "@/lib/utils";
import { Avatar } from "@/components/shared/avatar";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/shared/pagination";
import { VerifiedBadge } from "@/components/shared/verified-badge";
import { ProductGrid } from "@/components/products/product-grid";
import { Button, buttonVariants } from "@/components/ui/button";
import { ProductGridSkeleton, Skeleton } from "@/components/ui/skeleton";

interface StorefrontPayload {
  creator: Creator;
  items: Product[];
}

function StorefrontSkeleton() {
  return (
    <div className="container-page py-8 md:py-10" aria-busy="true" aria-label="Loading storefront">
      <Skeleton className="h-4 w-40" />
      <div className="card-base mt-5 flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
        <Skeleton className="h-24 w-24 rounded-full" />
        <div className="flex-1 space-y-3">
          <Skeleton className="h-8 w-64 max-w-full" />
          <Skeleton className="h-4 w-full max-w-lg" />
          <Skeleton className="h-4 w-3/4 max-w-md" />
          <div className="flex gap-3 pt-2">
            <Skeleton className="h-9 w-28 rounded-[10px]" />
            <Skeleton className="h-9 w-28 rounded-[10px]" />
          </div>
        </div>
      </div>
      <div className="mt-10">
        <ProductGridSkeleton count={8} />
      </div>
    </div>
  );
}

function CreatorStorefront() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = decodeURIComponent(String(params?.id || ""));

  const pageParam = Number(searchParams.get("page") || "1");
  const page = Number.isFinite(pageParam) && pageParam > 0 ? Math.floor(pageParam) : 1;

  const [creator, setCreator] = useState<Creator | null>(null);
  const [items, setItems] = useState<Product[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    setNotFound(false);
    try {
      const { data, meta: responseMeta } = await api.get<StorefrontPayload>(
        withQuery(`/api/sellers/${encodeURIComponent(id)}`, { page, limit: 12 }),
        { auth: "none" },
      );
      setCreator(data.creator);
      setItems(Array.isArray(data.items) ? data.items : []);
      setMeta(responseMeta ?? null);
    } catch (err) {
      setCreator(null);
      setItems([]);
      setMeta(null);
      if (err instanceof ApiError && (err.status === 404 || err.status === 400)) setNotFound(true);
      else setError(getErrorMessage(err, "We could not load this storefront right now."));
    } finally {
      setLoading(false);
    }
  }, [id, page]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const goToPage = (nextPage: number) => {
    const qs = nextPage > 1 ? `?page=${nextPage}` : "";
    router.push(`/creators/${id}${qs}`, { scroll: false });
    if (typeof document !== "undefined") {
      document.getElementById("storefront-products")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  if (loading && !creator) return <StorefrontSkeleton />;

  if (notFound) {
    return (
      <div className="container-page py-16 md:py-24">
        <EmptyState
          icon={Store}
          title="This storefront doesn't exist"
          description="The creator may have changed their store link, or the URL might be mistyped. Explore the marketplace to discover other creators."
          className="mx-auto max-w-xl"
          action={
            <>
              <Link href="/explore" className={buttonVariants({ variant: "primary" })}>
                Explore products
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/" className={buttonVariants({ variant: "secondary" })}>
                Back to home
              </Link>
            </>
          }
        />
      </div>
    );
  }

  if (error || !creator) {
    return (
      <div className="container-page py-16 md:py-24">
        <EmptyState
          icon={TriangleAlert}
          title="We could not load this storefront"
          description={error || "Something went wrong while fetching the creator profile."}
          className="mx-auto max-w-xl"
          action={
            <>
              <Button variant="primary" onClick={() => setReloadKey((value) => value + 1)}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Try again
              </Button>
              <Link href="/explore" className={buttonVariants({ variant: "secondary" })}>
                Back to Explore
              </Link>
            </>
          }
        />
      </div>
    );
  }

  const displayName = creator.displayName || creator.storeName || creator.name || "PixelMart Creator";
  const about = creator.description || creator.bio || "This creator has not written a store description yet.";

  return (
    <>
      {/* Breadcrumb */}
      <div className="border-b border-line bg-surface/60">
        <nav aria-label="Breadcrumb" className="container-page py-4 text-sm text-ink-muted">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link href="/" className="transition-colors hover:text-ink">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href="/explore" className="transition-colors hover:text-ink">
                Explore
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="max-w-[220px] truncate font-medium text-ink">
              {displayName}
            </li>
          </ol>
        </nav>
      </div>

      <div className="container-page py-8 md:py-10">
        {/* Creator header */}
        <section className="card-base relative overflow-hidden p-6 sm:p-8" aria-labelledby="creator-name">
          <div className="pixel-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
          <div
            className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-lime/40 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start">
            <div className="relative shrink-0">
              <Avatar name={displayName} src={creator.image} size="xl" className="border-2 border-ink shadow-hard" />
              {creator.verified ? (
                <span className="absolute -bottom-2 left-1/2 -translate-x-1/2">
                  <VerifiedBadge label="Verified" />
                </span>
              ) : null}
            </div>

            <div className="min-w-0 flex-1">
              <p className="eyebrow flex items-center gap-2 text-primary">
                <span className="inline-flex gap-0.5" aria-hidden="true">
                  <span className="h-2 w-2 bg-primary" />
                  <span className="h-2 w-2 bg-lime" />
                </span>
                Creator storefront
              </p>
              <h1
                id="creator-name"
                className="mt-2 font-display text-[clamp(1.9rem,3.6vw,2.75rem)] font-bold leading-[1.05] tracking-tight text-ink"
              >
                {displayName}
              </h1>
              {creator.name && creator.name !== displayName ? (
                <p className="mt-1.5 text-sm text-ink-muted">
                  Run by <span className="font-medium text-ink">{creator.name}</span>
                </p>
              ) : null}
              <p className="mt-4 max-w-[62ch] text-[15px] leading-relaxed text-ink-muted">{about}</p>

              <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-4">
                <div>
                  <dt className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                    <Package className="h-3.5 w-3.5" aria-hidden="true" />
                    Published products
                  </dt>
                  <dd className="mt-1 font-display text-2xl font-bold leading-none tracking-tight text-ink">
                    {formatNumber(creator.publishedCount ?? meta?.total ?? 0)}
                  </dd>
                </div>
                <div>
                  <dt className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                    <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                    Joined PixelMart
                  </dt>
                  <dd className="mt-1 font-display text-2xl font-bold leading-none tracking-tight text-ink">
                    {formatDate(creator.joinedAt || creator.createdAt)}
                  </dd>
                </div>
                <div>
                  <dt className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                    <Star className="h-3.5 w-3.5" aria-hidden="true" />
                    Trust status
                  </dt>
                  <dd className="mt-1.5">
                    {creator.verified ? (
                      <VerifiedBadge size="md" label="Verified creator" />
                    ) : (
                      <span className="inline-flex items-center rounded-full border border-ink/15 bg-paper px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                        Marketplace creator
                      </span>
                    )}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        {/* Products */}
        <section id="storefront-products" className="mt-10 scroll-mt-24" aria-labelledby="storefront-products-heading">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow text-primary">Storefront catalog</p>
              <h2 id="storefront-products-heading" className="display-3 mt-2 text-ink">
                Products by {displayName}
              </h2>
            </div>
            {meta ? (
              <p className="text-sm text-ink-muted" aria-live="polite">
                <span className="font-mono font-semibold text-ink">{formatNumber(meta.total)}</span>{" "}
                {meta.total === 1 ? "product" : "products"} available
              </p>
            ) : null}
          </div>

          <div className="mt-6">
            {loading ? (
              <ProductGridSkeleton count={8} />
            ) : items.length === 0 ? (
              <EmptyState
                icon={SearchX}
                title="No published products yet"
                description={`${displayName} doesn't have any approved listings right now. Check back soon, or explore other creators in the meantime.`}
                action={
                  <Link href="/explore" className={buttonVariants({ variant: "primary" })}>
                    Explore products
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                }
              />
            ) : (
              <>
                <ProductGrid products={items} columns={4} />
                <Pagination meta={meta} onPageChange={goToPage} className="mt-8" />
              </>
            )}
          </div>
        </section>

        {/* CTA */}
        <section className="mt-14 rounded-2xl border border-ink bg-ink p-6 text-paper shadow-hard sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-lime">Sell on PixelMart</p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-paper">
                Have launch-ready assets of your own?
              </h2>
              <p className="mt-1.5 max-w-[56ch] text-sm leading-relaxed text-paper/65">
                Open a storefront, pass a quick review and keep 90% of every sale.
              </p>
            </div>
            <Link href="/become-a-seller" className={buttonVariants({ variant: "lime", size: "lg" })}>
              Become a seller
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}

export default function CreatorStorefrontPage() {
  return (
    <Suspense fallback={<StorefrontSkeleton />}>
      <CreatorStorefront />
    </Suspense>
  );
}
