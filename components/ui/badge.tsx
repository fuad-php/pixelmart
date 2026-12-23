import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap",
  {
    variants: {
      variant: {
        neutral: "border-ink/15 bg-paper text-ink-muted",
        outline: "border-ink/25 bg-transparent text-ink",
        ink: "border-ink bg-ink text-paper",
        primary: "border-primary/30 bg-primary/10 text-primary-dark",
        lime: "border-ink/20 bg-lime text-ink",
        success: "border-success/25 bg-success/10 text-success",
        warning: "border-warning/25 bg-warning/10 text-warning",
        danger: "border-danger/25 bg-danger/10 text-danger",
      },
    },
    defaultVariants: { variant: "neutral" },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

const STATUS_MAP: Record<string, { label: string; variant: BadgeProps["variant"] }> = {
  pending: { label: "Pending", variant: "warning" },
  approved: { label: "Approved", variant: "success" },
  rejected: { label: "Rejected", variant: "danger" },
  archived: { label: "Archived", variant: "neutral" },
  paid: { label: "Paid", variant: "success" },
  failed: { label: "Failed", variant: "danger" },
  cancelled: { label: "Cancelled", variant: "neutral" },
  active: { label: "Active", variant: "success" },
  blocked: { label: "Blocked", variant: "danger" },
  buyer: { label: "Buyer", variant: "primary" },
  seller: { label: "Seller", variant: "lime" },
  admin: { label: "Admin", variant: "ink" },
  none: { label: "Not started", variant: "neutral" },
  visible: { label: "Visible", variant: "success" },
  removed: { label: "Removed", variant: "danger" },
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const entry = STATUS_MAP[status] || { label: status, variant: "neutral" as const };
  return (
    <Badge variant={entry.variant} className={className}>
      {entry.label}
    </Badge>
  );
}

export default Badge;
