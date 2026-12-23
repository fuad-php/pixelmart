import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const ICON_TONES = {
  ink: "border-ink/15 bg-ink text-lime",
  primary: "border-primary/20 bg-primary/10 text-primary-dark",
  lime: "border-ink/15 bg-lime text-ink",
  sky: "border-ink/10 bg-sky text-ink",
  mint: "border-ink/10 bg-mint text-ink",
  butter: "border-ink/10 bg-butter text-ink",
  blush: "border-ink/10 bg-blush text-ink",
  lilac: "border-ink/10 bg-lilac text-ink",
} as const;

export interface StatCardProps {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon: LucideIcon;
  tone?: keyof typeof ICON_TONES;
  className?: string;
}

/** Dashboard metric card: mono label, bold value, context line and tinted icon chip. */
export function StatCard({ label, value, hint, icon: Icon, tone = "ink", className }: StatCardProps) {
  return (
    <div className={cn("card-base relative overflow-hidden p-5", className)}>
      <span className="absolute right-4 top-4 inline-flex gap-0.5" aria-hidden="true">
        <span className="h-1.5 w-1.5 bg-ink/15" />
        <span className="h-1.5 w-1.5 bg-primary/30" />
      </span>
      <p className="pr-10 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">{label}</p>
      <div className="mt-3 flex items-end justify-between gap-3">
        <p className="font-display text-[30px] font-bold leading-none tracking-tight text-ink">{value}</p>
        <span className={cn("inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border", ICON_TONES[tone])}>
          <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
        </span>
      </div>
      {hint ? <p className="mt-3 text-[13px] leading-snug text-ink-muted">{hint}</p> : null}
    </div>
  );
}

export default StatCard;
