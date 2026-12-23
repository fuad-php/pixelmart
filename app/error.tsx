"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Home, RefreshCw, TriangleAlert } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";

/** Route-level error boundary: catches render/data errors below the root layout. */
export default function RootError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[pixelmart] route error:", error);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-paper px-5 py-16">
      <div className="card-base w-full max-w-lg p-6 text-center shadow-hard sm:p-10">
        <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-ink bg-danger text-white shadow-hard-sm">
          <TriangleAlert className="h-6 w-6" aria-hidden="true" />
        </span>
        <p className="eyebrow mt-5 text-danger">Something went wrong</p>
        <h1 className="mt-2 font-display text-3xl font-bold leading-tight tracking-tight text-ink">
          This page hit a snag.
        </h1>
        <p className="mx-auto mt-3 max-w-[46ch] text-[15px] leading-relaxed text-ink-muted">
          An unexpected error interrupted the page. Your cart, purchases and account are safe — try again, or head back
          home.
        </p>
        {error?.digest ? (
          <p className="mt-3 font-mono text-[11px] uppercase tracking-wider text-ink-muted">Reference: {error.digest}</p>
        ) : null}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Button variant="primary" size="lg" onClick={reset}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Try again
          </Button>
          <Link href="/" className={buttonVariants({ variant: "secondary", size: "lg" })}>
            <Home className="h-4 w-4" aria-hidden="true" />
            Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}
