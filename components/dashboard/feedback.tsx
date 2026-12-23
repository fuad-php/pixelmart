"use client";

import { ImageOff, RefreshCw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Inline error card used inside dashboards when a request fails. */
export function DashboardError({
  title = "We couldn't load this data",
  message,
  onRetry,
  retrying = false,
  className,
}: {
  title?: string;
  message?: string;
  onRetry: () => void;
  retrying?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("card-base flex flex-col items-center px-6 py-12 text-center", className)} role="alert">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-danger/30 bg-danger/10 text-danger">
        <TriangleAlert className="h-6 w-6" aria-hidden="true" />
      </span>
      <h3 className="mt-4 font-display text-lg font-bold tracking-tight text-ink">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-ink-muted">
        {message || "Something went wrong while talking to the API. Check your connection and try again."}
      </p>
      <Button variant="primary" className="mt-5" onClick={onRetry} loading={retrying}>
        {!retrying ? <RefreshCw className="h-4 w-4" aria-hidden="true" /> : null}
        Try again
      </Button>
    </div>
  );
}

/** Small product thumbnail with a graceful placeholder. */
export function Thumb({
  src,
  alt,
  className,
  imgClassName,
}: {
  src?: string | null;
  alt: string;
  className?: string;
  imgClassName?: string;
}) {
  return (
    <span
      className={cn(
        "relative inline-flex h-12 w-14 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-line bg-paper",
        className,
      )}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} loading="lazy" className={cn("h-full w-full object-cover", imgClassName)} />
      ) : (
        <ImageOff className="h-4 w-4 text-ink-muted" aria-hidden="true" />
      )}
    </span>
  );
}

/** Compact key/value row for detail panels. */
export function DetailRow({
  label,
  children,
  className,
}: {
  label: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-x-4 gap-y-1 border-b border-line py-2.5 text-sm last:border-0", className)}>
      <dt className="text-ink-muted">{label}</dt>
      <dd className="min-w-0 text-right font-medium text-ink">{children}</dd>
    </div>
  );
}

/** Section card with a title, optional action and padded body. */
export function Panel({
  title,
  description,
  action,
  children,
  className,
  bodyClassName,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("card-base overflow-hidden", className)} aria-label={title}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div className="min-w-0">
          <h2 className="font-display text-lg font-bold tracking-tight text-ink">{title}</h2>
          {description ? <p className="mt-0.5 text-sm text-ink-muted">{description}</p> : null}
        </div>
        {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
      </div>
      <div className={cn("p-5", bodyClassName)}>{children}</div>
    </section>
  );
}
