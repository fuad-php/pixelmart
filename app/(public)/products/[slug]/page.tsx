"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  ChevronRight,
  Download,
  GitCompareArrows,
  Heart,
  Info,
  PackageX,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  TriangleAlert,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import type { Product, ProductDetailPayload, ReviewSummary } from "@/lib/types";
import { ApiError, api } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { useCartStore } from "@/lib/cart-store";
import { MAX_COMPARE, useCompareStore } from "@/lib/compare-store";
import { categoryTint, formatBytes, formatDate, formatNumber } from "@/lib/format";
import { cn, getErrorMessage } from "@/lib/utils";
import { Avatar } from "@/components/shared/avatar";
import { Price } from "@/components/shared/price";
import { RatingStars } from "@/components/shared/rating-stars";
import { VerifiedBadge } from "@/components/shared/verified-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { ProductGrid } from "@/components/products/product-grid";
import { ProductSection } from "@/components/products/product-section";
import { ProductGallery } from "@/components/products/product-gallery";
import { ProductReviews } from "@/components/products/product-reviews";
import { DownloadButton } from "@/components/products/download-button";
import { WishlistButton } from "@/components/products/wishlist-button";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

function DetailSkeleton() {
  return (
    <div className="container-page py-8 md:py-10" aria-busy="true" aria-label="Loading product">
      <Skeleton className="h-4 w-72" />
      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-10">
        <div>
          <Skeleton className="aspect-[4/3] w-full rounded-2xl" />
          <div className="mt-4 grid grid-cols-5 gap-3">
            {[0, 1, 2, 3].map((index) => (
              <Skeleton key={index} className="aspect-[4/3] rounded-xl" />
            ))}
          </div>
        </div>
        <div className="card-base h-fit space-y-4 p-6">
          <Skeleton className="h-6 w-32 rounded-full" />
          <Skeleton className="h-10 w-4/5" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-10 w-36" />
          <Skeleton className="h-12 w-full rounded-[10px]" />
          <div className="flex gap-3">
            <Skeleton className="h-11 flex-1 rounded-[10px]" />
            <Skeleton className="h-11 w-11 rounded-[10px]" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const slug = decodeURIComponent(String(params?.slug || ""));

  const { data: session, isPending } = useSession();
  const user = session?.user as { id?: string; role?: string | null } | undefined;
  const isBuyer = Boolean(user) && user?.role === "buyer";
  const isGuest = !isPending && !user;

  const cartItems = useCartStore((state) => state.items);
  const cartHydrated = useCartStore((state) => state.hydrated);
  const addToCart = useCartStore((state) => state.addItem);

  const compareItems = useCompareStore((state) => state.items);
  const compareHydrated = useCompareStore((state) => state.hydrated);
  const addCompare = useCompareStore((state) => state.addItem);
  const removeCompare = useCompareStore((state) => state.removeItem);

  const [payload, setPayload] = useState<ProductDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [rating, setRating] = useState({ avg: 0, count: 0 });
  const [saved, setSaved] = useState(false);
  const [savedLoaded, setSavedLoaded] = useState(false);

  const authMode = user ? "optional" : "none";

  useEffect(() => {
    if (isPending) return;
    let active = true;
    setLoading(true);
    setError("");
    setNotFound(false);
    api
      .get<ProductDetailPayload>(`/api/products/${encodeURIComponent(slug)}`, { auth: authMode })
      .then(({ data }) => {
        if (!active) return;
        setPayload(data);
        setRating({ avg: data.product.ratingAvg, count: data.product.ratingCount });
      })
      .catch((err) => {
        if (!active) return;
        setPayload(null);
        if (err instanceof ApiError && err.status === 404) setNotFound(true);
        else setError(getErrorMessage(err, "We could not load this product right now."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, isPending, authMode, reloadKey]);

  // Wishlist state (buyers only).
  const productId = payload?.product.id;
  useEffect(() => {
    if (isPending) return;
    if (!isBuyer || !productId) {
      setSaved(false);
      setSavedLoaded(!isPending);
      return;
    }
    let active = true;
    setSavedLoaded(false);
    api
      .get<Product[]>("/api/wishlist")
      .then(({ data }) => {
        if (active) setSaved((data || []).some((item) => item.id === productId));
      })
      .catch(() => {
        if (active) setSaved(false);
      })
      .finally(() => {
        if (active) setSavedLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [isPending, isBuyer, productId]);

  const handleSummary = useCallback((summary: ReviewSummary) => {
    setRating({ avg: summary.average, count: summary.count });
  }, []);

  if (loading && !payload) {
    return (
      <>
        <DetailSkeleton />
      </>
    );
  }

  if (notFound) {
    return (
      <div className="container-page py-16 md:py-24">
        <EmptyState
          icon={PackageX}
          title="This product isn't available"
          description="It may have been archived by its creator, rejected in review, or the link might be wrong. Explore the catalog for something similar."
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

  if (error || !payload) {
    return (
      <div className="container-page py-16 md:py-24">
        <EmptyState
          icon={TriangleAlert}
          title="We could not load this product"
          description={error || "Something went wrong while fetching the listing."}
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

  const { product, seller, related, purchased } = payload;
  const inCart = cartHydrated && cartItems.some((item) => item.productId === product.id);
  const inCompare = compareHydrated && compareItems.some((item) => item.productId === product.id);
  const compareFull = compareItems.length >= MAX_COMPARE;
  const canBuy = !user || isBuyer; // guests can start a cart and are sent to login at checkout
  const version = product.updates?.[0]?.version || "1.0.0";

  const addProductToCart = () => {
    addToCart({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      thumbnail: product.thumbnail?.url || "",
      price: product.effectivePrice,
      regularPrice: product.price,
      sellerName: seller.name,
      categorySlug: product.categorySlug,
    });
  };

  const handleAddToCart = () => {
    if (!canBuy) return;
    if (inCart) {
      router.push("/checkout");
      return;
    }
    addProductToCart();
    toast.success("Added to cart", { description: product.name });
  };

  const handleBuyNow = () => {
    if (!canBuy) return;
    if (!inCart) addProductToCart();
    if (!user) {
      toast.info("Sign in to complete your purchase", { description: "Your cart is saved — we'll bring you right back." });
      router.push(`/login?redirect=${encodeURIComponent("/checkout")}`);
      return;
    }
    router.push("/checkout");
  };

  const handleCompare = () => {
    if (inCompare) {
      removeCompare(product.id);
      toast.success("Removed from comparison");
      return;
    }
    if (compareFull) {
      toast.info("Your comparison list is full", { description: `You can compare up to ${MAX_COMPARE} products at once.` });
      return;
    }
    addCompare({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      thumbnail: product.thumbnail?.url || "",
      price: product.price,
      effectivePrice: product.effectivePrice,
      discountPrice: product.discountPrice,
      categoryName: product.categoryName,
      categorySlug: product.categorySlug,
      fileType: product.fileType,
      fileSize: product.fileSize,
      ratingAvg: product.ratingAvg,
      ratingCount: product.ratingCount,
      totalSales: product.totalSales,
      sellerName: seller.name,
      sellerVerified: seller.verified,
    });
    toast.success("Added to comparison", { description: "Open the compare tray at the bottom of the page." });
  };

  const paragraphs = product.fullDescription
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean);

  return (
    <>
      {/* Breadcrumb */}
      <div className="border-b border-line bg-surface/60">
        <nav aria-label="Breadcrumb" className="container-page py-4">
          <ol className="flex flex-wrap items-center gap-1.5 text-sm text-ink-muted">
            <li>
              <Link href="/" className="transition-colors hover:text-ink">
                Home
              </Link>
            </li>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <li>
              <Link href="/explore" className="transition-colors hover:text-ink">
                Explore
              </Link>
            </li>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <li>
              <Link href={`/explore?category=${product.categorySlug}`} className="transition-colors hover:text-ink">
                {product.categoryName}
              </Link>
            </li>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <li aria-current="page" className="max-w-[220px] truncate font-medium text-ink sm:max-w-xs">
              {product.name}
            </li>
          </ol>
        </nav>
      </div>

      <div className="container-page py-8 md:py-10">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-10">
          {/* Gallery */}
          <div>
            <ProductGallery
              name={product.name}
              thumbnail={product.thumbnail}
              previewImages={product.previewImages}
              fileType={product.fileType}
              categoryName={product.categoryName}
              categorySlug={product.categorySlug}
            />
            <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "File type", value: `.${product.fileType.toUpperCase()}` },
                { label: "File size", value: formatBytes(product.fileSize) },
                { label: "Version", value: `v${version}` },
                { label: "Last updated", value: formatDate(product.updatedAt) },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-line bg-surface px-3.5 py-3">
                  <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">{item.label}</dt>
                  <dd className="mt-1 font-mono text-sm font-semibold text-ink">{item.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Buy box */}
          <div className="card-base h-fit p-5 sm:p-6 lg:sticky lg:top-[92px]">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/explore?category=${product.categorySlug}`}
                className={cn(
                  "inline-flex items-center rounded-full border border-ink/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider transition-transform hover:-translate-y-0.5",
                  categoryTint(product.categorySlug),
                )}
              >
                {product.categoryName}
              </Link>
              <span className="inline-flex items-center gap-1 rounded-md border border-ink bg-ink px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-paper">
                .{product.fileType}
              </span>
              {product.totalSales > 0 ? (
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  {formatNumber(product.totalSales)} sold
                </span>
              ) : null}
            </div>

            <h1 className="mt-3 font-display text-[clamp(1.75rem,3vw,2.4rem)] font-bold leading-[1.08] tracking-tight text-ink">
              {product.name}
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-ink-muted">{product.shortDescription}</p>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <RatingStars rating={rating.avg} count={rating.count} size="md" showValue />
              <a href="#reviews" className="text-sm font-semibold text-primary underline-offset-4 hover:underline">
                Read reviews
              </a>
            </div>

            <div className="mt-5 flex flex-wrap items-end justify-between gap-3 rounded-xl border border-line bg-paper px-4 py-4">
              <div>
                <Price price={product.price} discountPrice={product.discountPrice} size="lg" />
                <p className="mt-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
                  One-time purchase · lifetime access
                </p>
              </div>
              {product.discountPrice ? (
                <span className="rounded-full border border-ink/15 bg-lime px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-ink">
                  Save {formatUsdCompact(product.price - product.discountPrice)}
                </span>
              ) : null}
            </div>

            {purchased ? (
              <div className="mt-5 rounded-xl border border-success/30 bg-success/10 p-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-success">
                  <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                  You own this product
                </p>
                <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                  Payment is verified — grab the file below or manage it from your library.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <DownloadButton productId={product.id} label="Download file" variant="lime" size="md" />
                  <Link href="/dashboard/buyer/purchases" className={buttonVariants({ variant: "secondary", size: "md" })}>
                    My purchases
                  </Link>
                </div>
              </div>
            ) : null}

            {canBuy ? (
              <div className="mt-5 space-y-3">
                <Button variant="primary" size="lg" className="w-full" onClick={handleBuyNow}>
                  <Zap className="h-4 w-4" aria-hidden="true" />
                  {purchased ? "Buy again" : "Buy now"}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant={inCart ? "lime" : "secondary"}
                    size="md"
                    className="min-w-0 flex-1"
                    onClick={handleAddToCart}
                  >
                    {inCart ? <Check className="h-4 w-4" aria-hidden="true" /> : <ShoppingBag className="h-4 w-4" aria-hidden="true" />}
                    {inCart ? "In cart — go to checkout" : "Add to cart"}
                  </Button>

                  {isBuyer ? (
                    savedLoaded ? (
                      <WishlistButton
                        productId={product.id}
                        saved={saved}
                        onChange={setSaved}
                        variant="secondary"
                        size="md"
                        withLabel={false}
                        className="h-11 w-11"
                      />
                    ) : (
                      <Skeleton className="h-11 w-11 rounded-[10px]" />
                    )
                  ) : isGuest ? (
                    <Link
                      href={`/login?redirect=${encodeURIComponent(`/products/${product.slug}`)}`}
                      aria-label="Log in to save to your wishlist"
                      title="Log in to save to your wishlist"
                      className={cn(buttonVariants({ variant: "secondary", size: "md" }), "h-11 w-11 px-0")}
                    >
                      <Heart className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  ) : null}

                  <Button
                    variant={inCompare ? "lime" : "secondary"}
                    size="md"
                    onClick={handleCompare}
                    aria-pressed={inCompare}
                    title={inCompare ? "Remove from comparison" : "Add to comparison (max 3)"}
                    className="h-11 w-11 px-0"
                    aria-label={inCompare ? "Remove from comparison" : "Add to comparison"}
                  >
                    <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
                {isGuest ? (
                  <p className="text-xs leading-relaxed text-ink-muted">
                    Buying as a guest? Add to cart and you&apos;ll sign in (or create a buyer account) at checkout.
                  </p>
                ) : null}
              </div>
            ) : (
              <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm text-ink-muted">
                <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="leading-relaxed">Purchasing is available to buyer accounts. You can still compare this product.</span>
              </div>
            )}

            <ul className="mt-5 space-y-2.5 border-t border-line pt-5 text-sm text-ink-muted">
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                Secure Stripe checkout — prices verified server-side
              </li>
              <li className="flex items-start gap-2.5">
                <Download className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                Instant download from your library after payment
              </li>
              <li className="flex items-start gap-2.5">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
                Private file · signed links expire after 5 minutes
              </li>
            </ul>
          </div>
        </div>

        {/* Description + seller */}
        <div className="mt-12 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-10">
          <div className="min-w-0 space-y-8">
            <section aria-labelledby="about-product">
              <p className="eyebrow flex items-center gap-2 text-primary">
                <span className="inline-flex gap-0.5" aria-hidden="true">
                  <span className="h-2 w-2 bg-ink" />
                  <span className="h-2 w-2 bg-lime" />
                </span>
                About this product
              </p>
              <h2 id="about-product" className="display-3 mt-2 text-ink">
                What&apos;s inside
              </h2>
              <div className="mt-4 space-y-4 text-[15px] leading-relaxed text-ink-muted">
                {paragraphs.length > 0 ? (
                  paragraphs.map((paragraph, index) => (
                    <p key={index} className="whitespace-pre-line">
                      {paragraph}
                    </p>
                  ))
                ) : (
                  <p>{product.fullDescription}</p>
                )}
              </div>

              {product.tags.length > 0 ? (
                <ul className="mt-5 flex flex-wrap gap-2" aria-label="Tags">
                  {product.tags.map((tag) => (
                    <li key={tag}>
                      <Link
                        href={`/explore?q=${encodeURIComponent(tag)}`}
                        className="inline-flex rounded-full border border-ink/15 bg-surface px-3 py-1 font-mono text-xs font-medium text-ink-muted transition-colors hover:border-ink hover:bg-lime hover:text-ink"
                      >
                        #{tag}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>

            {product.updates.length > 0 ? (
              <section aria-labelledby="product-changelog" className="card-base p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="eyebrow text-primary">Changelog</p>
                    <h2 id="product-changelog" className="mt-1.5 font-display text-xl font-bold tracking-tight text-ink">
                      Product updates
                    </h2>
                  </div>
                  <RefreshCw className="h-5 w-5 text-ink-muted" aria-hidden="true" />
                </div>
                <ol className="mt-4 space-y-4">
                  {product.updates.map((update, index) => (
                    <li key={update.id} className="relative border-l-2 border-ink/10 pl-4">
                      <span
                        className={cn(
                          "absolute -left-[5px] top-1.5 h-2 w-2 rounded-full border border-ink",
                          index === 0 ? "bg-lime" : "bg-paper",
                        )}
                        aria-hidden="true"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md border border-ink bg-ink px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-paper">
                          v{update.version}
                        </span>
                        <p className="font-semibold text-ink">{update.title}</p>
                        <span className="font-mono text-[11px] text-ink-muted">{formatDate(update.createdAt)}</span>
                      </div>
                      {update.notes ? (
                        <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-ink-muted">{update.notes}</p>
                      ) : null}
                    </li>
                  ))}
                </ol>
              </section>
            ) : null}
          </div>

          {/* Seller card */}
          <aside className="space-y-4">
            <div className="card-base p-5 sm:p-6">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">Created by</p>
              <div className="mt-3 flex items-center gap-3">
                <Avatar name={seller.name} src={seller.image} size="lg" />
                <div className="min-w-0">
                  <p className="truncate font-display text-lg font-bold leading-tight tracking-tight text-ink">{seller.name}</p>
                  {seller.verified ? (
                    <div className="mt-1">
                      <VerifiedBadge />
                    </div>
                  ) : (
                    <p className="mt-0.5 text-xs text-ink-muted">PixelMart creator</p>
                  )}
                </div>
              </div>
              {seller.bio ? <p className="mt-3 line-clamp-4 text-sm leading-relaxed text-ink-muted">{seller.bio}</p> : null}
              <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4 text-sm">
                <div>
                  <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">Products</dt>
                  <dd className="mt-0.5 font-display text-xl font-bold leading-none text-ink">{formatNumber(seller.publishedCount || 0)}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">Joined</dt>
                  <dd className="mt-0.5 font-mono text-sm font-semibold text-ink">{formatDate(seller.joinedAt)}</dd>
                </div>
              </dl>
              <Link
                href={`/creators/${seller.id}`}
                className={cn(buttonVariants({ variant: "secondary", size: "md" }), "mt-4 w-full")}
              >
                View storefront
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="rounded-[14px] border border-ink bg-ink p-5 text-paper">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-lime">Spec sheet</p>
              <dl className="mt-3 space-y-2.5 text-sm">
                {[
                  ["Category", product.categoryName],
                  ["File type", `.${product.fileType.toUpperCase()}`],
                  ["File size", formatBytes(product.fileSize)],
                  ["Version", `v${version}`],
                  ["Sales", formatNumber(product.totalSales)],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between gap-3 border-b border-paper/10 pb-2 last:border-0 last:pb-0">
                    <dt className="text-paper/55">{label}</dt>
                    <dd className="font-mono text-xs font-semibold text-paper">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </aside>
        </div>

        {/* Reviews */}
        <div className="mt-14 border-t border-line pt-12">
          <ProductReviews
            productId={product.id}
            productSlug={product.slug}
            purchased={purchased}
            onSummary={handleSummary}
          />
        </div>

        {/* Related */}
        {related.length > 0 ? (
          <div className="mt-16 border-t border-line pt-12">
            <ProductSection
              eyebrow="Keep exploring"
              title="Related products"
              description={`More ${product.categoryName.toLowerCase()} from PixelMart creators.`}
              href={`/explore?category=${product.categorySlug}`}
              linkLabel={`All ${product.categoryName}`}
            >
              <ProductGrid products={related} columns={4} />
            </ProductSection>
          </div>
        ) : null}
      </div>
    </>
  );
}

/** Small local helper — avoids importing a second formatter just for the savings chip. */
function formatUsdCompact(cents: number) {
  const value = (Number(cents) || 0) / 100;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}
