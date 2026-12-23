"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, RefreshCw, RotateCcw, ShoppingBag, TriangleAlert, XCircle } from "lucide-react";
import type { PaymentVerifyResult } from "@/lib/types";
import { api } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

function FailedSkeleton() {
  return (
    <div className="container-page py-16 md:py-24" aria-busy="true">
      <div className="card-base mx-auto max-w-xl space-y-4 p-8 text-center">
        <Skeleton className="mx-auto h-16 w-16 rounded-2xl" />
        <Skeleton className="mx-auto h-8 w-72 max-w-full" />
        <Skeleton className="mx-auto h-4 w-full max-w-md" />
        <Skeleton className="mx-auto h-11 w-56 rounded-[10px]" />
      </div>
    </div>
  );
}

function PaymentFailedContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id") || "";
  const { data: session, isPending } = useSession();
  const user = session?.user as { role?: string | null } | undefined;

  const [checking, setChecking] = useState(Boolean(sessionId));
  const [orderNumber, setOrderNumber] = useState("");
  const checked = useRef(false);

  // If Stripe actually captured the payment (e.g. a delayed method), send the buyer to the success page.
  useEffect(() => {
    if (isPending || !sessionId || checked.current) return;
    if (!user) {
      setChecking(false);
      return;
    }
    if (user.role !== "buyer") {
      setChecking(false);
      return;
    }
    checked.current = true;
    let active = true;
    api
      .post<PaymentVerifyResult>("/api/payments/verify", { sessionId })
      .then(({ data }) => {
        if (!active) return;
        setOrderNumber(data.order?.orderNumber || "");
        if (data.status === "paid") {
          router.replace(`/payment/success?session_id=${encodeURIComponent(sessionId)}`);
          return;
        }
        setChecking(false);
      })
      .catch(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [isPending, sessionId, user, router]);

  if (isPending || checking) return <FailedSkeleton />;

  return (
    <div className="container-page py-14 md:py-20">
      <div className="card-base relative mx-auto max-w-xl overflow-hidden p-6 text-center shadow-hard sm:p-10">
        <div className="pixel-grid pointer-events-none absolute inset-0 opacity-50" aria-hidden="true" />
        <div className="relative">
          <span className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-2xl border border-ink bg-danger text-white shadow-hard-sm">
            <XCircle className="h-7 w-7" aria-hidden="true" />
          </span>
          <p className="eyebrow mt-5 text-danger">Payment failed</p>
          <h1 className="display-3 mt-2 text-ink">That payment didn&apos;t go through.</h1>
          <p className="mx-auto mt-3 max-w-[48ch] text-[15px] leading-relaxed text-ink-muted">
            Stripe couldn&apos;t complete the charge, so the order was not paid and no download links were issued. This is
            usually a declined card or an interrupted payment — nothing has been lost.
          </p>
          {orderNumber ? (
            <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-ink/15 bg-paper px-3 py-1 font-mono text-xs font-semibold text-ink">
              Order {orderNumber} · failed
            </p>
          ) : null}

          <ul className="mx-auto mt-6 max-w-md space-y-2.5 text-left text-sm text-ink-muted">
            {[
              "Check your card details, expiry date and billing address.",
              "Try a different payment method — Stripe supports all major cards.",
              "If your bank declined the charge, give them a quick call or use another card.",
            ].map((tip) => (
              <li key={tip} className="flex items-start gap-2.5">
                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
                <span className="leading-relaxed">{tip}</span>
              </li>
            ))}
          </ul>

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/checkout" className={buttonVariants({ variant: "primary", size: "lg" })}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Try checkout again
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/explore" className={buttonVariants({ variant: "secondary", size: "lg" })}>
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              Back to Explore
            </Link>
          </div>

          <p className="mt-6 text-xs leading-relaxed text-ink-muted">
            Seeing a charge on your statement anyway?{" "}
            <Link href="/dashboard/buyer/purchases" className="font-medium text-primary underline-offset-4 hover:underline">
              Check your purchases
            </Link>{" "}
            — if Stripe confirmed the payment, the order will show as paid automatically. Still stuck?{" "}
            <Link href="/contact" className="font-medium text-primary underline-offset-4 hover:underline">
              Contact support
            </Link>
            .
          </p>
          <p className="mt-4 inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
            <RefreshCw className="h-3 w-3" aria-hidden="true" />
            No money was captured for this attempt
          </p>
        </div>
      </div>
    </div>
  );
}

export default function PaymentFailedPage() {
  return (
    <Suspense fallback={<FailedSkeleton />}>
      <PaymentFailedContent />
    </Suspense>
  );
}
