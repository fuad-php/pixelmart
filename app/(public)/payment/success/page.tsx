"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import {
  ArrowRight,
  BadgeCheck,
  Clock,
  CreditCard,
  Download,
  LayoutDashboard,
  LogIn,
  Mail,
  PackageX,
  RefreshCw,
  ReceiptText,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import type { Order, Payment, PaymentVerifyResult } from "@/lib/types";
import { ApiError, api } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { useCartStore } from "@/lib/cart-store";
import { formatDate, formatDateTime, formatUsd } from "@/lib/format";
import { cn, getErrorMessage, sleep } from "@/lib/utils";
import { DownloadButton } from "@/components/products/download-button";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

type Phase = "verifying" | "paid" | "pending" | "failed" | "cancelled" | "error" | "missing";

const POLL_ATTEMPTS = 3;
const POLL_DELAY_MS = 1600;

function SuccessCheck() {
  return (
    <motion.span
      initial={{ scale: 0.7, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 18 }}
      className="relative inline-flex h-20 w-20 items-center justify-center rounded-[22px] border border-ink bg-lime shadow-hard"
    >
      <svg viewBox="0 0 52 52" className="h-10 w-10" fill="none" aria-hidden="true">
        <motion.path
          d="M13 27.5 L22.5 36.5 L39 16.5"
          stroke="#151515"
          strokeWidth="5"
          strokeLinecap="square"
          strokeLinejoin="miter"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.45, delay: 0.15, ease: "easeOut" }}
        />
      </svg>
      <span className="absolute -right-2 -top-2 inline-flex gap-0.5" aria-hidden="true">
        <span className="h-2 w-2 bg-primary" />
        <span className="h-2 w-2 bg-ink" />
      </span>
    </motion.span>
  );
}

function PageSkeleton() {
  return (
    <div className="container-page py-12" aria-busy="true" aria-label="Loading payment status">
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="card-base flex flex-col items-center gap-4 p-8 text-center">
          <Skeleton className="h-20 w-20 rounded-[22px]" />
          <Skeleton className="h-9 w-72 max-w-full" />
          <Skeleton className="h-4 w-96 max-w-full" />
          <Skeleton className="h-4 w-64 max-w-full" />
        </div>
        <div className="card-base space-y-4 p-6">
          <Skeleton className="h-5 w-40" />
          {[0, 1].map((index) => (
            <div key={index} className="flex items-center gap-4">
              <Skeleton className="h-16 w-20 rounded-xl" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/3" />
              </div>
              <Skeleton className="h-9 w-28 rounded-[10px]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SummaryRow({ label, value, strong = false }: { label: React.ReactNode; value: React.ReactNode; strong?: boolean }) {
  return (
    <div className={cn("flex items-center justify-between gap-3", strong && "border-t border-line pt-3.5")}>
      <dt className={cn("text-sm", strong ? "font-display text-lg font-bold tracking-tight text-ink" : "text-ink-muted")}>
        {label}
      </dt>
      <dd
        className={cn(
          "font-mono font-semibold",
          strong ? "font-display text-2xl font-bold leading-none tracking-tight text-ink" : "text-sm text-ink",
        )}
      >
        {value}
      </dd>
    </div>
  );
}

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id") || "";
  const orderId = searchParams.get("order_id") || "";

  const { data: session, isPending } = useSession();
  const user = session?.user as { id?: string; role?: string | null } | undefined;
  const isBuyer = Boolean(user) && user?.role === "buyer";

  const [phase, setPhase] = useState<Phase>("verifying");
  const [order, setOrder] = useState<Order | null>(null);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  const activeRun = useRef(0);
  const removeMany = useCartStore((state) => state.removeMany);

  const currentPath = useMemo(() => {
    const qs = searchParams.toString();
    return qs ? `/payment/success?${qs}` : "/payment/success";
  }, [searchParams]);

  const load = useCallback(async () => {
    const run = activeRun.current + 1;
    activeRun.current = run;
    setError("");

    if (!sessionId && !orderId) {
      setPhase("missing");
      return;
    }

    setPhase("verifying");
    try {
      if (sessionId) {
        // Server-side verification with Stripe. A few short retries cover webhook lag.
        let result: PaymentVerifyResult | null = null;
        for (let i = 0; i < POLL_ATTEMPTS; i += 1) {
          if (activeRun.current !== run) return;
          setAttempt(i + 1);
          const { data } = await api.post<PaymentVerifyResult>("/api/payments/verify", { sessionId });
          result = data;
          if (data.status !== "pending") break;
          if (i < POLL_ATTEMPTS - 1) await sleep(POLL_DELAY_MS);
        }
        if (activeRun.current !== run) return;
        const finalStatus = result?.status || "pending";
        setOrder(result?.order ?? null);
        setPayment(result?.payment ?? null);
        if (finalStatus === "paid") setPhase("paid");
        else if (finalStatus === "failed") setPhase("failed");
        else if (finalStatus === "cancelled") setPhase("cancelled");
        else setPhase("pending");
        return;
      }

      const { data } = await api.get<{ order: Order; payment: Payment | null }>(
        `/api/buyer/orders/${encodeURIComponent(orderId)}`,
      );
      if (activeRun.current !== run) return;
      setOrder(data.order);
      setPayment(data.payment);
      if (data.order.status === "paid") setPhase("paid");
      else if (data.order.status === "failed") setPhase("failed");
      else if (data.order.status === "cancelled") setPhase("cancelled");
      else setPhase("pending");
    } catch (err) {
      if (activeRun.current !== run) return;
      if (err instanceof ApiError && err.status === 404) {
        setPhase("missing");
      } else {
        setError(getErrorMessage(err, "We could not confirm your payment right now."));
        setPhase("error");
      }
    }
  }, [sessionId, orderId]);

  // Wait until the session is known so buyers get an authenticated verification call.
  useEffect(() => {
    if (isPending) return;
    if (!sessionId && !orderId) {
      setPhase("missing");
      return;
    }
    if (!user) return; // guests see the sign-in prompt instead
    if (!isBuyer) return; // sellers/admins see the role notice instead
    void load();
  }, [isPending, user, isBuyer, sessionId, orderId, load, reloadKey]);

  // Payment is confirmed: now it is safe to remove the purchased items from the cart.
  useEffect(() => {
    if (phase !== "paid" || !order?.items?.length) return;
    removeMany(order.items.map((item) => item.productId));
  }, [phase, order, removeMany]);

  if (isPending) return <PageSkeleton />;

  // ── Guests ───────────────────────────────────────────────────────────
  if (!user) {
    return (
      <div className="container-page py-16 md:py-24">
        <div className="card-base mx-auto max-w-lg p-6 text-center shadow-hard sm:p-10">
          <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-ink bg-ink text-lime">
            <LogIn className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="eyebrow mt-5 text-primary">Payment status</p>
          <h1 className="mt-2 font-display text-3xl font-bold leading-tight tracking-tight text-ink">Sign in to see your order</h1>
          <p className="mx-auto mt-3 max-w-[46ch] text-[15px] leading-relaxed text-ink-muted">
            Payment confirmations are tied to your PixelMart account. Sign in with the buyer account you used at checkout
            and we&apos;ll show your receipt and downloads.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href={`/login?redirect=${encodeURIComponent(currentPath)}`}
              className={buttonVariants({ variant: "primary", size: "lg" })}
            >
              Sign in
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/explore" className={buttonVariants({ variant: "secondary", size: "lg" })}>
              Explore products
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ── Non-buyer roles ──────────────────────────────────────────────────
  if (!isBuyer) {
    return (
      <div className="container-page py-16 md:py-24">
        <div className="card-base mx-auto max-w-lg p-6 text-center shadow-hard sm:p-10">
          <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-ink bg-paper text-ink">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="eyebrow mt-5 text-primary">Payment status</p>
          <h1 className="mt-2 font-display text-3xl font-bold leading-tight tracking-tight text-ink">Orders belong to buyer accounts</h1>
          <p className="mx-auto mt-3 max-w-[46ch] text-[15px] leading-relaxed text-ink-muted">
            You&apos;re signed in as {user.role}. Purchases are only available to buyer accounts, so there is no order to
            show here.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href={user.role === "admin" ? "/dashboard/admin" : "/dashboard/seller"}
              className={buttonVariants({ variant: "primary", size: "lg" })}
            >
              Go to my dashboard
            </Link>
            <Link href="/explore" className={buttonVariants({ variant: "secondary", size: "lg" })}>
              Explore products
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ── Verifying ────────────────────────────────────────────────────────
  if (phase === "verifying") {
    return (
      <div className="container-page py-16 md:py-24">
        <div className="card-base mx-auto max-w-lg p-6 text-center shadow-hard sm:p-10" role="status" aria-live="polite">
          <div className="mx-auto grid w-fit grid-cols-3 gap-1.5" aria-hidden="true">
            {Array.from({ length: 9 }).map((_, index) => (
              <span
                key={index}
                className={cn(
                  "h-3.5 w-3.5 animate-pixel-pulse",
                  index % 3 === 1 ? "bg-primary" : index % 2 === 0 ? "bg-ink" : "bg-lime",
                )}
                style={{ animationDelay: `${index * 90}ms` }}
              />
            ))}
          </div>
          <p className="eyebrow mt-6 text-primary">Confirming payment</p>
          <h1 className="mt-2 font-display text-3xl font-bold leading-tight tracking-tight text-ink">
            Verifying with Stripe…
          </h1>
          <p className="mx-auto mt-3 max-w-[46ch] text-[15px] leading-relaxed text-ink-muted">
            Hang tight — we&apos;re confirming your payment directly with Stripe and unlocking your downloads. This
            usually takes a couple of seconds.
          </p>
          {attempt > 1 ? (
            <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.16em] text-ink-muted">
              Check {attempt} of {POLL_ATTEMPTS}
            </p>
          ) : null}
        </div>
      </div>
    );
  }

  // ── Missing / error / not paid ───────────────────────────────────────
  if (phase !== "paid" || !order) {
    const copy: Record<Exclude<Phase, "paid" | "verifying">, { title: string; body: string; icon: typeof Clock; tone: "warning" | "danger" | "neutral" }> = {
      missing: {
        title: "No order to show",
        body: "This page needs a payment reference from Stripe. If you just completed a purchase, open your purchases list to find the order — otherwise head back to your cart.",
        icon: PackageX,
        tone: "neutral",
      },
      pending: {
        title: "Payment is still processing",
        body: "Stripe hasn't confirmed the payment yet. Some payment methods take a little longer to settle. Refresh in a moment — your order will flip to paid automatically once Stripe confirms it.",
        icon: Clock,
        tone: "warning",
      },
      failed: {
        title: "This payment didn't go through",
        body: "Stripe reported the payment as failed. No money was captured and the products are still in the marketplace — you can try checkout again with the same or a different payment method.",
        icon: TriangleAlert,
        tone: "danger",
      },
      cancelled: {
        title: "This checkout was cancelled",
        body: "The payment session was cancelled or expired before it completed. Your cart is kept in this browser, so you can pick up right where you left off.",
        icon: ShoppingBag,
        tone: "neutral",
      },
      error: {
        title: "We couldn't confirm your payment",
        body: error || "Something went wrong while talking to the API. If you were charged, your order will still be marked paid by Stripe's webhook — check your purchases in a moment.",
        icon: TriangleAlert,
        tone: "danger",
      },
    };
    const view = copy[phase as Exclude<Phase, "paid" | "verifying">];
    const Icon = view.icon;
    const toneClasses =
      view.tone === "warning"
        ? "border-warning/30 bg-warning/10 text-warning"
        : view.tone === "danger"
          ? "border-danger/30 bg-danger/10 text-danger"
          : "border-ink/15 bg-paper text-ink";
    const showRetry = phase === "pending" || phase === "error";

    return (
      <div className="container-page py-16 md:py-24">
        <div className="card-base mx-auto max-w-xl p-6 text-center shadow-hard sm:p-10">
          <span className={cn("mx-auto inline-flex h-16 w-16 items-center justify-center rounded-2xl border", toneClasses)}>
            <Icon className="h-7 w-7" aria-hidden="true" />
          </span>
          <p className="eyebrow mt-5 text-primary">Payment status</p>
          <h1 className="mt-2 font-display text-3xl font-bold leading-tight tracking-tight text-ink">{view.title}</h1>
          <p className="mx-auto mt-3 max-w-[50ch] text-[15px] leading-relaxed text-ink-muted">{view.body}</p>
          {order?.orderNumber ? (
            <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-ink/15 bg-paper px-3 py-1 font-mono text-xs font-semibold text-ink">
              <ReceiptText className="h-3.5 w-3.5" aria-hidden="true" />
              Order {order.orderNumber}
            </p>
          ) : null}

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            {showRetry ? (
              <Button variant="primary" size="lg" onClick={() => setReloadKey((value) => value + 1)}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                {phase === "pending" ? "Refresh status" : "Try again"}
              </Button>
            ) : null}
            {phase === "pending" || phase === "error" || phase === "failed" ? (
              <Link href="/checkout" className={buttonVariants({ variant: showRetry ? "secondary" : "primary", size: "lg" })}>
                Back to cart
              </Link>
            ) : null}
            {phase === "missing" || phase === "cancelled" ? (
              <Link href="/explore" className={buttonVariants({ variant: "primary", size: "lg" })}>
                Explore products
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : null}
            <Link href="/dashboard/buyer/purchases" className={buttonVariants({ variant: "secondary", size: "lg" })}>
              My purchases
            </Link>
          </div>
          <p className="mt-5 text-xs leading-relaxed text-ink-muted">
            Need a hand?{" "}
            <Link href="/contact" className="font-medium text-primary underline-offset-4 hover:underline">
              Contact support
            </Link>{" "}
            with your order number and we&apos;ll sort it out.
          </p>
        </div>
      </div>
    );
  }

  // ── Paid ─────────────────────────────────────────────────────────────
  const paidAt = order.paidAt || order.updatedAt;

  return (
    <div className="container-page py-10 md:py-14">
      <div className="mx-auto max-w-3xl">
        {/* Hero */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="card-base relative overflow-hidden p-6 text-center shadow-hard sm:p-10"
          aria-labelledby="payment-success-heading"
        >
          <div className="pixel-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
          <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-lime/50 blur-3xl" aria-hidden="true" />
          <div className="relative flex flex-col items-center">
            <SuccessCheck />
            <p className="eyebrow mt-6 text-success">Payment confirmed</p>
            <h1 id="payment-success-heading" className="display-2 mt-2 text-ink">
              You&apos;re all set — your files are ready.
            </h1>
            <p className="mx-auto mt-3 max-w-[54ch] text-[15px] leading-relaxed text-ink-muted">
              Stripe confirmed your payment and your order is now marked <strong className="font-semibold text-ink">paid</strong>.
              Download your products below, or find them any time in your buyer library.
            </p>

            <dl className="mt-6 flex flex-wrap justify-center gap-2.5">
              <div className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-paper px-3.5 py-1.5">
                <ReceiptText className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">Order</dt>
                <dd className="font-mono text-xs font-bold text-ink">{order.orderNumber}</dd>
              </div>
              <div className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-paper px-3.5 py-1.5">
                <Clock className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">Paid</dt>
                <dd className="font-mono text-xs font-bold text-ink">{formatDateTime(paidAt)}</dd>
              </div>
              <div className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-paper px-3.5 py-1.5">
                <BadgeCheck className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">Total</dt>
                <dd className="font-mono text-xs font-bold text-ink">{formatUsd(order.total)}</dd>
              </div>
            </dl>

            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link href="/dashboard/buyer" className={buttonVariants({ variant: "primary", size: "lg" })}>
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                Open my library
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/explore" className={buttonVariants({ variant: "secondary", size: "lg" })}>
                Keep exploring
              </Link>
            </div>
          </div>
        </motion.section>

        {/* Items + downloads */}
        <section className="card-base mt-5 overflow-hidden" aria-labelledby="order-items-heading">
          <div className="flex items-center justify-between gap-3 border-b border-line bg-paper/70 px-5 py-4 sm:px-6">
            <h2 id="order-items-heading" className="font-display text-lg font-bold tracking-tight text-ink">
              Your downloads
            </h2>
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
              {order.items.length} {order.items.length === 1 ? "file" : "files"} · private &amp; signed
            </span>
          </div>
          <ul className="divide-y divide-line">
            {order.items.map((item) => (
              <li key={item.productId} className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
                <div className="flex min-w-0 flex-1 items-center gap-4">
                  <Link
                    href={`/products/${item.slug}`}
                    className="block h-16 w-20 shrink-0 overflow-hidden rounded-xl border border-line bg-paper"
                  >
                    {item.thumbnail ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.thumbnail} alt={item.name} className="h-full w-full object-cover" loading="lazy" />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-ink-muted">
                        <Download className="h-4 w-4" aria-hidden="true" />
                      </span>
                    )}
                  </Link>
                  <div className="min-w-0">
                    <Link
                      href={`/products/${item.slug}`}
                      className="font-display text-[16px] font-bold leading-snug tracking-tight text-ink transition-colors hover:text-primary"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-0.5 text-sm text-ink-muted">
                      by <span className="font-medium text-ink">{item.sellerName || "PixelMart Creator"}</span>
                    </p>
                    <p className="mt-1 font-mono text-xs text-ink-muted">
                      {formatUsd(item.lineTotal)}
                      {item.lineTotal < item.regularPrice ? (
                        <span className="ml-2 text-ink-muted line-through">{formatUsd(item.regularPrice)}</span>
                      ) : null}
                    </p>
                  </div>
                </div>
                <DownloadButton productId={item.productId} label="Download" variant="lime" size="md" className="w-full sm:w-auto" />
              </li>
            ))}
          </ul>
        </section>

        {/* Receipt */}
        <section className="card-base mt-5 p-5 sm:p-6" aria-labelledby="receipt-heading">
          <div className="flex items-center justify-between gap-3">
            <h2 id="receipt-heading" className="font-display text-lg font-bold tracking-tight text-ink">
              Receipt
            </h2>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-success/25 bg-success/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-success">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Verified by server
            </span>
          </div>

          <div className="mt-4 grid gap-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <dl className="space-y-2.5">
              <SummaryRow label="Subtotal" value={formatUsd(order.subtotal)} />
              <SummaryRow
                label={
                  <>
                    Discount{" "}
                    {order.coupon ? <span className="font-mono text-[11px] text-success">({order.coupon.code})</span> : null}
                  </>
                }
                value={order.discount > 0 ? `−${formatUsd(order.discount)}` : "—"}
              />
              <SummaryRow label="Total paid" value={formatUsd(order.total)} strong />
            </dl>

            <dl className="space-y-2.5 rounded-xl border border-line bg-paper/70 p-4 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-muted">Payment</dt>
                <dd className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-ink">
                  <CreditCard className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                  {payment?.gatewayRef?.cardBrand
                    ? `${payment.gatewayRef.cardBrand.toUpperCase()}${payment.gatewayRef.cardLast4 ? ` •••• ${payment.gatewayRef.cardLast4}` : ""}`
                    : payment?.gateway
                      ? payment.gateway.toUpperCase()
                      : "Stripe"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-muted">Order date</dt>
                <dd className="font-mono text-xs font-semibold text-ink">{formatDate(order.createdAt)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-muted">Order status</dt>
                <dd className="font-mono text-xs font-semibold uppercase text-success">Paid</dd>
              </div>
              {payment?.transactionId ? (
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-ink-muted">Transaction</dt>
                  <dd className="max-w-[55%] truncate font-mono text-xs font-semibold text-ink" title={payment.transactionId}>
                    {payment.transactionId}
                  </dd>
                </div>
              ) : null}
              {payment?.gatewayRef?.receiptUrl ? (
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-ink-muted">Stripe receipt</dt>
                  <dd>
                    <a
                      href={payment.gatewayRef.receiptUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-primary underline-offset-4 hover:underline"
                    >
                      View receipt
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </dd>
                </div>
              ) : null}
            </dl>
          </div>

          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-ink/10 bg-paper px-4 py-3 text-sm text-ink-muted">
            <Mail className="mt-0.5 h-4 w-4 shrink-0 text-ink" aria-hidden="true" />
            <span className="leading-relaxed">
              A receipt was sent to your account email by Stripe. Download links in your library are signed and expire
              after 5 minutes — request a fresh one whenever you need it.
            </span>
          </div>
        </section>

        {/* Upsell strip */}
        <div className="mt-6 flex flex-col items-center justify-between gap-4 rounded-2xl border border-ink bg-ink p-5 text-paper sm:flex-row sm:p-6">
          <div className="flex items-start gap-3">
            <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-lime" aria-hidden="true" />
            <div>
              <p className="font-display text-lg font-bold leading-tight tracking-tight">Loved it? Leave the creator a review.</p>
              <p className="mt-1 text-sm leading-relaxed text-paper/65">
                Verified buyers can rate and review every product from the dashboard.
              </p>
            </div>
          </div>
          <Link href="/dashboard/buyer/reviews" className={buttonVariants({ variant: "lime", size: "md" })}>
            Write a review
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PaymentSuccessContent />
    </Suspense>
  );
}
