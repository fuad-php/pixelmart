import { BadgeCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export function VerifiedBadge({
  className,
  label = "Verified",
  size = "sm",
}: {
  className?: string;
  label?: string;
  size?: "sm" | "md";
}) {
  return (
    <span
      title="Identity and business details reviewed by PixelMart"
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-ink/15 bg-sky font-mono font-semibold uppercase tracking-wider text-ink",
        size === "sm" ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-[11px]",
        className,
      )}
    >
      <BadgeCheck className={cn(size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4", "text-primary")} aria-hidden="true" />
      {label}
    </span>
  );
}

export default VerifiedBadge;
