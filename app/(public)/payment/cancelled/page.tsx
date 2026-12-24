"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Compass, ReceiptText, RotateCcw, ShieldCheck, ShoppingBag, Undo2 } from "lucide-react";
import type { PaymentVerifyResult } from "@/lib/types";
import { api } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { buttonVariants } from "@/components/ui/button";
import { PixelLoader } from "@/components/ui/skeleton";

function PaymentCancelledContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id") || "";
  const { data: session, isPending } = useSession();
  const user = session?.user as { role?: string | null } | undefined;

  const [cancelling, setCancelling] = useState(Boolean(sessionId));
  const [orderNumber, setOrderNumber] = useState("");
  const [cancelError, setCancelError] = useState(false);
  const requested = useRef(false);

  // Tell the API the hosted checkout was abandoned so the pending order is closed.
  // If Stripe already captured the payment, forward to the success page instead.
  useEffect(() => {
    if (isPending || !sessionId || requested.current) return;
    if (!user || user.role !== "buyer") {
      setCancelling(false);
      return;
    }
    requested.current = true;
    let active = true;
    api
      .post<PaymentVerifyResult>("/api/payments/cancel", { sessionId })
      .then(({ data }) => {
        if (!active) return;
        setOrderNumber(data.order?.orderNumber || "");
        // Paid, or an async payment still settling — track it on the success page instead.
        if (data.status === "paid" || data.status === "pending") {
          router.replace(`/payment/success?session_id=${encodeURIComponent(sessionId)}`);
          return;
        }
        setCancelling(false);
      })
      .catch(() => {
        // The API could not confirm the cancellation (network/rate limit); warn the buyer
        // instead of claiming no charge was made.
        if (!active) return;
        setCancelError(true);
        setCancelling(false);
      });
    return () => {
      active = false;
    };
  }, [isPending, sessionId, user, router]);

  if (isPending || cancelling) {
    return (
      <div className="container-page py-20">
        <PixelLoader label={cancelling ? "Closing your checkout session" : "Loading"} />
      </div>
    );
  }

  return (
    <div className="container-page py-14 md:py-20">
      <div className="card-base relative mx-auto max-w-xl overflow-hidden p-6 text-center shadow-hard sm:p-10">
        <div className="pixel-grid pointer-events-none absolute inset-0 opacity-50" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-butter/70 blur-3xl" aria-hidden="true" />
        <div className="relative">
          <span className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-2xl border border-ink bg-butter text-ink shadow-hard-sm">
            <Undo2 className="h-7 w-7" aria-hidden="true" />
          </span>
          <p className="eyebrow mt-5 text-warning">Checkout cancelled</p>
          <h1 className="display-3 mt-2 text-ink">No charge — your cart is right where you left it.</h1>
          <p className="mx-auto mt-3 max-w-[50ch] text-[15px] leading-relaxed text-ink-muted">
            You left Stripe&apos;s checkout before completing the payment. The order was cancelled, nothing was charged,
            and the products are still saved in your cart on this device.
          </p>
          {orderNumber ? (
            <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-ink/15 bg-paper px-3 py-1 font-mono text-xs font-semibold text-ink">
              <ReceiptText className="h-3.5 w-3.5" aria-hidden="true" />
              Order {orderNumber} · cancelled
            </p>
          ) : null}
          {cancelError ? (
            <p
              role="alert"
              className="mx-auto mt-4 max-w-[46ch] rounded-xl border border-warning/30 bg-warning/10 px-3.5 py-3 text-sm leading-relaxed text-ink"
            >
              We couldn&apos;t confirm this cancellation with the server just now. If you entered payment details on
              Stripe, check your purchases before trying again.
            </p>
          ) : null}

          <ul className="mx-auto mt-6 grid max-w-md gap-2.5 text-left text-sm text-ink-muted">
            {[
              "Your cart items were not purchased and remain in the cart.",
              "No payment was taken and no coupon usage was consumed.",
              "You can restart checkout whenever you're ready — prices are confirmed again on the server.",
            ].map((line) => (
              <li key={line} className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                <span className="leading-relaxed">{line}</span>
              </li>
            ))}
          </ul>

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/checkout" className={buttonVariants({ variant: "primary", size: "lg" })}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Return to checkout
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/explore" className={buttonVariants({ variant: "secondary", size: "lg" })}>
              <Compass className="h-4 w-4" aria-hidden="true" />
              Keep exploring
            </Link>
          </div>

          <p className="mt-6 inline-flex items-center gap-1.5 text-xs text-ink-muted">
            <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
            Changed your mind?{" "}
            <Link href="/dashboard/buyer/purchases" className="font-medium text-primary underline-offset-4 hover:underline">
              View your past purchases
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function PaymentCancelledPage() {
  return (
    <Suspense
      fallback={
        <div className="container-page py-20">
          <PixelLoader label="Loading" />
        </div>
      }
    >
      <PaymentCancelledContent />
    </Suspense>
  );
}
