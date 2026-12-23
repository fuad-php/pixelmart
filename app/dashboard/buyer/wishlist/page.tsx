"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Heart, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { Product } from "@/lib/types";
import { api } from "@/lib/api";
import { useCartStore } from "@/lib/cart-store";
import { categoryTint, formatNumber } from "@/lib/format";
import { cn, getErrorMessage } from "@/lib/utils";
import { DashboardHeading } from "@/components/dashboard/page-heading";
import { DashboardError, Thumb } from "@/components/dashboard/feedback";
import { EmptyState } from "@/components/shared/empty-state";
import { Price } from "@/components/shared/price";
import { RatingStars } from "@/components/shared/rating-stars";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

function WishlistSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="Loading wishlist">
      {[0, 1, 2, 3, 4, 5].map((index) => (
        <div key={index} className="card-base flex gap-4 p-4">
          <Skeleton className="h-24 w-28 shrink-0 rounded-xl" />
          <div className="flex-1 space-y-2.5">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-9 w-full rounded-[10px]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function BuyerWishlistPage() {
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [pendingId, setPendingId] = useState<string | null>(null);

  const cartItems = useCartStore((state) => state.items);
  const addItem = useCartStore((state) => state.addItem);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get<Product[]>("/api/wishlist");
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getErrorMessage(err, "We could not load your wishlist."));
    } finally {
      setLoading(false);
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const handleRemove = async (product: Product) => {
    setPendingId(product.id);
    try {
      await api.delete(`/api/wishlist/${product.id}`);
      setItems((previous) => previous.filter((item) => item.id !== product.id));
      toast.success("Removed from wishlist", { description: product.name });
    } catch (err) {
      toast.error("Could not remove item", { description: getErrorMessage(err) });
    } finally {
      setPendingId(null);
    }
  };

  const handleAddToCart = (product: Product) => {
    const inCart = cartItems.some((item) => item.productId === product.id);
    if (inCart) {
      toast.info("Already in your cart", { description: product.name });
      return;
    }
    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      thumbnail: product.thumbnail?.url || "",
      price: product.effectivePrice,
      regularPrice: product.price,
      sellerName: product.seller?.name || "PixelMart Creator",
      categorySlug: product.categorySlug,
    });
    toast.success("Added to cart", { description: product.name });
  };

  const inCartCount = items.filter((product) => cartItems.some((item) => item.productId === product.id)).length;

  return (
    <div className="space-y-6">
      <DashboardHeading
        title="My wishlist"
        description="Products you've saved for later. Move them to your cart when you're ready — prices and discounts are confirmed again at checkout."
        actions={
          <>
            {inCartCount > 0 ? (
              <Link href="/checkout" className={buttonVariants({ variant: "secondary", size: "md" })}>
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                View cart ({inCartCount})
              </Link>
            ) : null}
            <Link href="/explore" className={buttonVariants({ variant: "primary", size: "md" })}>
              Explore products
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </>
        }
      />

      {error && items.length === 0 && !loading ? (
        <DashboardError
          title="We couldn't load your wishlist"
          message={error}
          onRetry={() => setReloadKey((value) => value + 1)}
          retrying={loading}
        />
      ) : !loaded ? (
        <WishlistSkeleton />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Nothing saved yet"
          description="Tap the heart on any product to keep it here. Wishlisted items stay in your account, so you can pick up where you left off on any device."
          action={
            <Link href="/explore" className={buttonVariants({ variant: "primary", size: "md" })}>
              Find something you love
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          }
        />
      ) : (
        <>
          <p className="text-sm text-ink-muted" aria-live="polite">
            <span className="font-mono font-semibold text-ink">{items.length}</span> saved product
            {items.length === 1 ? "" : "s"}
            {loading ? " · refreshing…" : ""}
          </p>
          <ul className={cn("grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3", loading && "opacity-60 transition-opacity")}>
            {items.map((product) => {
              const inCart = cartItems.some((item) => item.productId === product.id);
              const removing = pendingId === product.id;
              return (
                <li key={product.id} className="card-base flex flex-col overflow-hidden">
                  <div className="flex gap-4 p-4">
                    <Link
                      href={`/products/${product.slug}`}
                      className="relative block h-28 w-32 shrink-0 overflow-hidden rounded-xl border border-line bg-paper"
                      aria-label={`View ${product.name}`}
                    >
                      <Thumb src={product.thumbnail?.url} alt={product.name} className="h-full w-full rounded-none border-0" />
                      <span
                        className={cn(
                          "absolute left-1.5 top-1.5 inline-flex max-w-[calc(100%-12px)] items-center truncate rounded-full border border-ink/10 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider",
                          categoryTint(product.categorySlug),
                        )}
                      >
                        {product.categoryName}
                      </span>
                    </Link>

                    <div className="min-w-0 flex-1">
                      <h2 className="font-display text-[16px] font-bold leading-snug tracking-tight text-ink">
                        <Link href={`/products/${product.slug}`} className="line-clamp-2 transition-colors hover:text-primary">
                          {product.name}
                        </Link>
                      </h2>
                      <p className="mt-1 truncate text-sm text-ink-muted">
                        by <span className="font-medium text-ink">{product.seller?.name || "PixelMart Creator"}</span>
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <RatingStars rating={product.ratingAvg} count={product.ratingCount} size="sm" />
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                          {formatNumber(product.totalSales)} sold
                        </span>
                      </div>
                      <div className="mt-2">
                        <Price price={product.price} discountPrice={product.discountPrice} size="sm" />
                      </div>
                    </div>
                  </div>

                  <div className="mt-auto flex items-center gap-2 border-t border-line bg-paper/50 px-4 py-3">
                    <Button
                      variant={inCart ? "secondary" : "primary"}
                      size="sm"
                      className={cn("flex-1", inCart && "bg-lime")}
                      onClick={() => handleAddToCart(product)}
                    >
                      {inCart ? <Check className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
                      {inCart ? "In cart" : "Add to cart"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void handleRemove(product)}
                      loading={removing}
                      disabled={removing}
                      aria-label={`Remove ${product.name} from wishlist`}
                      className="text-ink-muted hover:text-danger"
                    >
                      {!removing ? <Trash2 className="h-4 w-4" aria-hidden="true" /> : null}
                      Remove
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
