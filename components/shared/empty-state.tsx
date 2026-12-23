import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  tone?: "paper" | "card";
}

export function EmptyState({ icon: Icon, title, description, action, className, tone = "card" }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center px-6 py-12 text-center",
        tone === "card" ? "card-base" : "",
        className,
      )}
    >
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-ink/10 bg-paper">
        <Icon className="h-6 w-6 text-ink-muted" aria-hidden="true" />
      </span>
      <h3 className="mt-4 font-display text-lg font-bold tracking-tight text-ink">{title}</h3>
      {description ? <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-ink-muted">{description}</p> : null}
      {action ? <div className="mt-5 flex flex-wrap items-center justify-center gap-3">{action}</div> : null}
    </div>
  );
}

export default EmptyState;
