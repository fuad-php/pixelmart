import Link from "next/link";
import { cn } from "@/lib/utils";

/** 3×3 pixel tile mark (ultramarine / lime / ink squares forming a "P" bag). */
export function PixelMark({ className, size = 32 }: { className?: string; size?: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      width={size}
      height={size}
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      <rect width="32" height="32" rx="6" fill="#151515" />
      <rect x="5" y="5" width="7" height="7" fill="#2B2AD6" />
      <rect x="12.5" y="5" width="7" height="7" fill="#2B2AD6" />
      <rect x="20" y="5" width="7" height="7" fill="#D9F24B" />
      <rect x="5" y="12.5" width="7" height="7" fill="#2B2AD6" />
      <rect x="12.5" y="12.5" width="7" height="7" fill="#D9F24B" />
      <rect x="20" y="12.5" width="7" height="7" fill="#2B2AD6" />
      <rect x="5" y="20" width="7" height="7" fill="#2B2AD6" />
      <rect x="12.5" y="20" width="7" height="7" fill="#2B2AD6" />
      <rect x="20" y="20" width="7" height="7" fill="#F6F4EE" />
    </svg>
  );
}

export interface LogoProps {
  href?: string;
  /** Wordmark colour: `ink` for light backgrounds, `paper` for dark backgrounds. */
  tone?: "ink" | "paper";
  size?: number;
  className?: string;
  wordmarkClassName?: string;
  showWordmark?: boolean;
}

export function Logo({ href = "/", tone = "ink", size = 34, className, wordmarkClassName, showWordmark = true }: LogoProps) {
  const content = (
    <>
      <PixelMark size={size} />
      {showWordmark ? (
        <span
          className={cn(
            "font-display text-[22px] font-bold leading-none tracking-[-0.035em]",
            tone === "paper" ? "text-paper" : "text-ink",
            wordmarkClassName,
          )}
        >
          Pixel<span className={tone === "paper" ? "text-lime" : "text-primary"}>Mart</span>
        </span>
      ) : null}
    </>
  );

  if (!href) {
    return <span className={cn("inline-flex items-center gap-2.5", className)}>{content}</span>;
  }

  return (
    <Link
      href={href}
      aria-label="PixelMart home"
      className={cn("inline-flex items-center gap-2.5 rounded-lg", className)}
    >
      {content}
    </Link>
  );
}

export default Logo;
