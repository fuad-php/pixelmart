"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  ExternalLink,
  GitCompareArrows,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { MAX_COMPARE, useCompareStore, type CompareItem } from "@/lib/compare-store";
import { useCartStore } from "@/lib/cart-store";
import { categoryTint, formatBytes, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { DashboardHeading } from "@/components/dashboard/page-heading";
import { EmptyState } from "@/components/shared/empty-state";
import { Price } from "@/components/shared/price";
import { RatingStars } from "@/components/shared/rating-stars";
import { VerifiedBadge } from "@/components/shared/verified-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Skeleton } from "@/components/ui/skeleton";

interface CompareRow {
  label: string;
  /** Render the cell value for one product. */
  render: (item: CompareItem) => React.ReactNode;
}

function CompareSkeleton() {
  return (
    <div className="card-base overflow-hidden" aria-busy="true" aria-label="Loading comparison">
      <div className="grid grid-cols-4 gap-4 border-b border-line bg-paper/70 p-5">
        {[0, 1, 2, 3].map((index) => (
          <Skeleton key={index} className="h-6 w-full" />
        ))}
      </div>
      <div className="space-y-5 p-5">
        {[0, 1, 2, 3, 4].map((index) => (
          <div key={index} className="grid grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((cell) => (
              <Skeleton key={cell} className="h-5 w-full" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function BuyerComparePage() {
  const items = useCompareStore((state) => state.items);
  const hydrated = useCompareStore((state) => state.hydrated);
  const removeItem = useCompareStore((state) => state.removeItem);
  const clear = useCompareStore((state) => state.clear);

  const cartItems = useCartStore((state) => state.items);
  const addItem = useCartStore((state) => state.addItem);

  const [confirmClear, setConfirmClear] = useState(false);

  const handleAddToCart = (item: CompareItem) => {
    if (cartItems.some((cartItem) => cartItem.productId === item.productId)) {
      toast.info("Already in your cart", { description: item.name });
      return;
    }
    addItem({
      productId: item.productId,
      slug: item.slug,
      name: item.name,
      thumbnail: item.thumbnail,
      price: item.effectivePrice,
      regularPrice: item.price,
      sellerName: item.sellerName || "PixelMart Creator",
      categorySlug: item.categorySlug,
    });
    toast.success("Added to cart", { description: item.name });
  };

  const handleRemove = (item: CompareItem) => {
    removeItem(item.productId);
    toast.success("Removed from comparison", { description: item.name });
  };

  const handleClear = () => {
    clear();
    setConfirmClear(false);
    toast.success("Comparison cleared");
  };

  const rows: CompareRow[] = [
    {
      label: "Price",
      render: (item) => <Price price={item.price} discountPrice={item.discountPrice} size="md" />,
    },
    {
      label: "Category",
      render: (item) => (
        <span
          className={cn(
            "inline-flex items-center rounded-full border border-ink/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider",
            categoryTint(item.categorySlug),
          )}
        >
          {item.categoryName}
        </span>
      ),
    },
    {
      label: "File type",
      render: (item) => (
        <span className="inline-flex items-center rounded-md border border-ink bg-ink px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-paper">
          .{item.fileType || "zip"}
        </span>
      ),
    },
    {
      label: "File size",
      render: (item) => <span className="font-mono text-sm text-ink">{formatBytes(item.fileSize)}</span>,
    },
    {
      label: "Rating",
      render: (item) => <RatingStars rating={item.ratingAvg} count={item.ratingCount} size="sm" showValue />,
    },
    {
      label: "Total sales",
      render: (item) => (
        <span className="font-mono text-sm font-semibold text-ink">
          {formatNumber(item.totalSales)} <span className="font-normal text-ink-muted">sold</span>
        </span>
      ),
    },
    {
      label: "Seller",
      render: (item) => (
        <span className="inline-flex flex-wrap items-center gap-2">
          <span className="font-medium text-ink">{item.sellerName || "PixelMart Creator"}</span>
          {item.sellerVerified ? <VerifiedBadge /> : null}
        </span>
      ),
    },
    {
      label: "Status",
      render: (item) => {
        const inCart = cartItems.some((cartItem) => cartItem.productId === item.productId);
        return inCart ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-success/25 bg-success/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-success">
            <Check className="h-3 w-3" aria-hidden="true" />
            In your cart
          </span>
        ) : (
          <span className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">Not in cart</span>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <DashboardHeading
        title="Compare products"
        description={`Put up to ${MAX_COMPARE} products side by side — price, category, file type, size, rating, sales and seller — and pick the right one for your project.`}
        actions={
          <>
            {items.length > 0 ? (
              <Button variant="ghost" size="md" onClick={() => setConfirmClear(true)} className="text-ink-muted hover:text-danger">
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Clear all
              </Button>
            ) : null}
            <Link href="/explore" className={buttonVariants({ variant: "secondary", size: "md" })}>
              Add products
              <Plus className="h-4 w-4" aria-hidden="true" />
            </Link>
          </>
        }
      />

      {!hydrated ? (
        <CompareSkeleton />
      ) : items.length === 0 ? (
        <EmptyState
          icon={GitCompareArrows}
          title="Nothing to compare yet"
          description={`Open any product and choose "Compare" to add it here. You can line up to ${MAX_COMPARE} products side by side — the comparison is saved in this browser.`}
          action={
            <Link href="/explore" className={buttonVariants({ variant: "primary", size: "md" })}>
              Browse products
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          }
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink-muted" aria-live="polite">
              Comparing <span className="font-mono font-semibold text-ink">{items.length}</span> of {MAX_COMPARE} possible
              products
            </p>
            {items.length < MAX_COMPARE ? (
              <Link
                href="/explore"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline"
              >
                Add {MAX_COMPARE - items.length} more to compare
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : (
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                Comparison full · remove one to add another
              </span>
            )}
          </div>

          <div className="card-base overflow-hidden">
            <div className="overflow-x-auto thin-scrollbar">
              <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                <caption className="sr-only">Side-by-side comparison of saved products</caption>
                <thead>
                  <tr className="border-b border-line bg-paper/80">
                    <th
                      scope="col"
                      className="w-[150px] px-5 py-4 align-bottom font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted"
                    >
                      Spec
                    </th>
                    {items.map((item) => (
                      <th key={item.productId} scope="col" className="min-w-[200px] px-4 py-4 align-top">
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => handleRemove(item)}
                            aria-label={`Remove ${item.name} from comparison`}
                            title="Remove from comparison"
                            className="absolute -right-1 -top-1 z-10 inline-flex h-7 w-7 items-center justify-center rounded-lg border border-ink/15 bg-surface text-ink-muted transition-colors hover:border-ink hover:text-danger"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <Link
                            href={`/products/${item.slug}`}
                            className="block aspect-[4/3] w-full overflow-hidden rounded-xl border border-line bg-paper"
                            aria-label={`View ${item.name}`}
                          >
                            {item.thumbnail ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={item.thumbnail} alt={item.name} className="h-full w-full object-cover" loading="lazy" />
                            ) : (
                              <span className="flex h-full w-full items-center justify-center font-mono text-[10px] uppercase tracking-widest text-ink-muted">
                                No preview
                              </span>
                            )}
                          </Link>
                          <Link
                            href={`/products/${item.slug}`}
                            className="mt-3 block font-display text-[15px] font-bold leading-snug tracking-tight text-ink transition-colors hover:text-primary"
                          >
                            <span className="line-clamp-2">{item.name}</span>
                          </Link>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.map((row) => (
                    <tr key={row.label} className="align-top transition-colors hover:bg-paper/40">
                      <th
                        scope="row"
                        className="bg-paper/40 px-5 py-4 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted"
                      >
                        {row.label}
                      </th>
                      {items.map((item) => (
                        <td key={item.productId} className="px-4 py-4">
                          {row.render(item)}
                        </td>
                      ))}
                    </tr>
                  ))}
                  <tr className="bg-paper/40">
                    <th
                      scope="row"
                      className="px-5 py-4 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted"
                    >
                      Actions
                    </th>
                    {items.map((item) => {
                      const inCart = cartItems.some((cartItem) => cartItem.productId === item.productId);
                      return (
                        <td key={item.productId} className="px-4 py-4">
                          <div className="flex flex-col gap-2">
                            <Button
                              variant={inCart ? "secondary" : "primary"}
                              size="sm"
                              className={cn("w-full", inCart && "bg-lime")}
                              onClick={() => handleAddToCart(item)}
                            >
                              {inCart ? <Check className="h-4 w-4" aria-hidden="true" /> : <ShoppingBag className="h-4 w-4" aria-hidden="true" />}
                              {inCart ? "In cart" : "Add to cart"}
                            </Button>
                            <Link
                              href={`/products/${item.slug}`}
                              className={cn(buttonVariants({ variant: "secondary", size: "sm" }), "w-full")}
                            >
                              View product
                              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            </Link>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-paper px-4 py-3.5 text-sm text-ink-muted">
            <span className="leading-relaxed">
              Ready to buy? Everything in your comparison can be checked out together in one secure Stripe payment.
            </span>
            <Link href="/checkout" className={buttonVariants({ variant: "secondary", size: "sm" })}>
              Go to checkout
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </>
      )}

      <ConfirmDialog
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        onConfirm={handleClear}
        title="Clear the comparison?"
        description="All products will be removed from this comparison. Your cart and wishlist are not affected."
        confirmLabel="Clear all"
        variant="danger"
      />
    </div>
  );
}
