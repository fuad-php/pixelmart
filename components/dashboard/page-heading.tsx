import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface DashboardHeadingProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}

/** Page heading used inside every dashboard workspace. */
export function DashboardHeading({ title, description, actions, className }: DashboardHeadingProps) {
  return (
    <div className={cn("flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0">
        <h1 className="font-display text-[26px] font-bold leading-tight tracking-tight text-ink sm:text-[32px]">{title}</h1>
        {description ? <p className="mt-1.5 max-w-[65ch] text-[15px] leading-relaxed text-ink-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div> : null}
    </div>
  );
}

export default DashboardHeading;
