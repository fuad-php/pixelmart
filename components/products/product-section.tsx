import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Reveal } from "@/components/shared/reveal";

export interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  href?: string;
  linkLabel?: string;
  className?: string;
  tone?: "light" | "dark";
}

export function SectionHeading({ eyebrow, title, description, href, linkLabel = "View all", className, tone = "light" }: SectionHeadingProps) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-4", className)}>
      <div className="max-w-2xl">
        {eyebrow ? (
          <p className={cn("eyebrow flex items-center gap-2", tone === "dark" ? "text-lime" : "text-primary")}>
            <span className="inline-flex gap-0.5" aria-hidden="true">
              <span className={cn("h-2 w-2", tone === "dark" ? "bg-lime" : "bg-ink")} />
              <span className={cn("h-2 w-2", tone === "dark" ? "bg-primary" : "bg-primary")} />
            </span>
            {eyebrow}
          </p>
        ) : null}
        <h2 className={cn("display-2 mt-3", tone === "dark" ? "text-paper" : "text-ink")}>{title}</h2>
        {description ? (
          <p className={cn("mt-3 max-w-[60ch] text-base leading-relaxed", tone === "dark" ? "text-paper/70" : "text-ink-muted")}>
            {description}
          </p>
        ) : null}
      </div>
      {href ? (
        <Link
          href={href}
          className={cn(
            "group inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold underline-offset-4 transition-colors hover:underline",
            tone === "dark" ? "text-lime" : "text-primary",
          )}
        >
          {linkLabel}
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
      ) : null}
    </div>
  );
}

export interface ProductSectionProps extends SectionHeadingProps {
  children: ReactNode;
  delay?: number;
}

/** Section header + content wrapped in a scroll reveal. */
export function ProductSection({ children, delay = 0, ...heading }: ProductSectionProps) {
  return (
    <Reveal delay={delay}>
      <SectionHeading {...heading} />
      <div className="mt-8">{children}</div>
    </Reveal>
  );
}

export default ProductSection;
