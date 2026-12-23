import { discountPercent, formatUsd } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface PriceProps {
  price: number;
  discountPrice?: number | null;
  size?: "sm" | "md" | "lg";
  className?: string;
  /** Hide the "% off" chip when space is tight. */
  showBadge?: boolean;
}

const SIZES = {
  sm: { now: "text-base", was: "text-xs", badge: "text-[10px] px-1.5 py-0.5" },
  md: { now: "text-xl", was: "text-sm", badge: "text-[11px] px-2 py-0.5" },
  lg: { now: "text-3xl", was: "text-base", badge: "text-xs px-2 py-1" },
};

/** Price block: bold effective price, struck-through regular price and a lime "% off" chip. */
export function Price({ price, discountPrice, size = "md", className, showBadge = true }: PriceProps) {
  const hasDiscount = Boolean(discountPrice && discountPrice > 0 && discountPrice < price);
  const effective = hasDiscount ? (discountPrice as number) : price;
  const percent = hasDiscount ? discountPercent(price, discountPrice) : 0;
  const s = SIZES[size];

  return (
    <span className={cn("inline-flex flex-wrap items-baseline gap-x-2 gap-y-1", className)}>
      <span className={cn("font-display font-bold leading-none tracking-tight text-ink", s.now)}>
        {formatUsd(effective)}
      </span>
      {hasDiscount ? (
        <>
          <span className={cn("font-mono text-ink-muted line-through decoration-ink-muted/60", s.was)}>
            {formatUsd(price)}
          </span>
          {showBadge ? (
            <span className={cn("inline-flex items-center rounded-full border border-ink/15 bg-lime font-mono font-bold uppercase tracking-wide text-ink", s.badge)}>
              -{percent}%
            </span>
          ) : null}
        </>
      ) : null}
    </span>
  );
}

export default Price;
