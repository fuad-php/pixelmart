import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  align?: "left" | "center";
  className?: string;
}

/** Public page heading block (eyebrow + display-2 title + lede + optional actions). */
export function PageHeader({ eyebrow, title, description, actions, align = "left", className }: PageHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-5",
        align === "center" ? "items-center text-center" : "md:flex-row md:items-end md:justify-between",
        className,
      )}
    >
      <div className={cn("max-w-2xl", align === "center" && "mx-auto")}>
        {eyebrow ? (
          <p className={cn("eyebrow flex items-center gap-2 text-primary", align === "center" && "justify-center")}>
            <span className="inline-flex gap-0.5" aria-hidden="true">
              <span className="h-2 w-2 bg-primary" />
              <span className="h-2 w-2 bg-lime" />
            </span>
            {eyebrow}
          </p>
        ) : null}
        <h1 className="display-2 mt-3 text-ink">{title}</h1>
        {description ? <p className="mt-3 max-w-[62ch] text-base leading-relaxed text-ink-muted md:text-lg">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-3">{actions}</div> : null}
    </div>
  );
}

export default PageHeader;
