"use client";

import Link from "next/link";
import { ArrowUpRight, Check, Plus } from "lucide-react";
import { toast } from "sonner";
import type { Product } from "@/lib/types";
import { categoryTint, formatNumber } from "@/lib/format";
import { useCartStore } from "@/lib/cart-store";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { RatingStars } from "@/components/shared/rating-stars";
import { Price } from "@/components/shared/price";

export interface ProductCardProps {
  product: Product;
  className?: string;
  /** Compact variant hides the seller row (used inside dense lists). */
  compact?: boolean;
}

/**
 * Marketplace product card — fixed structure in equal-height grids:
 * 4:3 thumbnail → category chip + file badge → 2-line title → seller → rating → price + quick add → View details.
 */
export function ProductCard({ product, className, compact = false }: ProductCardProps) {
  const inCart = useCartStore((state) => state.items.some((item) => item.productId === product.id));
  const addItem = useCartStore((state) => state.addItem);

  const quickAdd = () => {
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

  return (
    <article className={cn("card-base card-interactive group flex h-full flex-col overflow-hidden", className)}>
      <Link
        href={`/products/${product.slug}`}
        className="relative block aspect-[4/3] w-full overflow-hidden border-b border-line bg-paper"
        aria-label={`View ${product.name}`}
      >
        {product.thumbnail?.url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.thumbnail.url}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center font-mono text-xs uppercase tracking-widest text-ink-muted">
            No preview
          </span>
        )}
        <span
          className={cn(
            "absolute left-3 top-3 inline-flex max-w-[62%] items-center truncate rounded-full border border-ink/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider",
            categoryTint(product.categorySlug),
          )}
        >
          {product.categoryName}
        </span>
        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-md border border-ink bg-ink px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-paper">
          .{product.fileType}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
            {formatNumber(product.totalSales)} sold
          </span>
          <span className="inline-flex gap-0.5" aria-hidden="true">
            <span className="h-1.5 w-1.5 bg-ink" />
            <span className="h-1.5 w-1.5 bg-primary" />
          </span>
        </div>

        <h3 className="mt-2 font-display text-[17px] font-bold leading-snug tracking-tight text-ink">
          <Link href={`/products/${product.slug}`} className="line-clamp-2 transition-colors hover:text-primary">
            {product.name}
          </Link>
        </h3>

        {!compact ? (
          <p className="mt-1.5 truncate text-sm text-ink-muted">
            by <span className="font-medium text-ink">{product.seller?.name || "PixelMart Creator"}</span>
          </p>
        ) : null}

        <div className="mt-2.5">
          <RatingStars rating={product.ratingAvg} count={product.ratingCount} size="sm" />
        </div>

        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <Price price={product.price} discountPrice={product.discountPrice} size="md" />
          <button
            type="button"
            onClick={quickAdd}
            aria-label={inCart ? `${product.name} is in your cart` : `Add ${product.name} to cart`}
            title={inCart ? "In your cart" : "Add to cart"}
            className={cn(
              "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-ink shadow-hard-sm transition-all",
              inCart ? "bg-lime text-ink" : "bg-surface text-ink hover:-translate-x-px hover:-translate-y-px hover:bg-lime hover:shadow-hard",
            )}
          >
            {inCart ? <Check className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>

        <Link
          href={`/products/${product.slug}`}
          className={cn(buttonVariants({ variant: "secondary", size: "sm" }), "mt-3.5 w-full")}
        >
          View details
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

export default ProductCard;
