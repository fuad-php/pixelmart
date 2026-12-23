"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  CreditCard,
  Download,
  Info,
  LockKeyhole,
  LogIn,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  TicketPercent,
  Trash2,
  TriangleAlert,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import type { CheckoutResult } from "@/lib/types";
import { ApiError, api } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { cartSubtotal, useCartStore } from "@/lib/cart-store";
import { formatUsd } from "@/lib/format";
import { cn, getErrorMessage } from "@/lib/utils";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

interface AppliedCoupon {
  /** Cart fingerprint the coupon was validated against — cleared automatically when the cart changes. */
  key: string;
  code: string;
  type: "percent" | "fixed";
  value: number;
  subtotal: number;
  discount: number;
  total: number;
}

const STEPS = [
  { label: "Cart", icon: ShoppingBag },
  { label: "Secure payment", icon: CreditCard },
  { label: "Instant download", icon: Download },
];

function CheckoutSkeleton() {
  return (
    <div className="container-page py-10" aria-busy="true" aria-label="Loading checkout">
      <Skeleton className="h-4 w-36" />
      <Skeleton className="mt-3 h-10 w-64" />
      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-4">
          {[0, 1, 2].map((index) => (
            <div key={index} className="card-base flex items-center gap-4 p-4">
              <Skeleton className="h-20 w-24 rounded-xl" />
              <div className="flex-1 space-y-2.5">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/3" />
                <Skeleton className="h-5 w-20" />
              </div>
            </div>
          ))}
        </div>
        <div className="card-base h-fit space-y-4 p-6">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-11 w-full rounded-[10px]" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-12 w-full rounded-[10px]" />
        </div>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const user = session?.user as { id?: string; role?: string | null; name?: string | null } | undefined;
  const isBuyer = Boolean(user) && user?.role === "buyer";

  const items = useCartStore((state) => state.items);
  const hydrated = useCartStore((state) => state.hydrated);
  const removeItem = useCartStore((state) => state.removeItem);
  const removeMany = useCartStore((state) => state.removeMany);

  const [couponInput, setCouponInput] = useState("");
  const [couponError, setCouponError] = useState("");
  const [applying, setApplying] = useState(false);
  const [applied, setApplied] = useState<AppliedCoupon | null>(null);
  const [placing, setPlacing] = useState(false);
  const [checkoutError, setCheckoutError] = useState<{ code: string; message: string } | null>(null);

  const productIds = useMemo(() => items.map((item) => item.productId), [items]);
  const cartKey = useMemo(() => [...productIds].sort().join(","), [productIds]);

  // A coupon is only honoured while it matches the exact cart it was validated against.
  const activeCoupon = applied && applied.key === cartKey ? applied : null;

  const subtotal = cartSubtotal(items);
  const discount = activeCoupon ? Math.min(activeCoupon.discount, subtotal) : 0;
  const total = Math.max(0, subtotal - discount);

  const loading = !hydrated || isPending;

  const handleApplyCoupon = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCouponError("");
    const code = couponInput.trim().toUpperCase();
    if (code.length < 3) {
      setCouponError("Enter a coupon code to apply.");
      return;
    }
    if (productIds.length === 0) return;
    setApplying(true);
    try {
      const { data } = await api.post<{
        coupon: { code: string; type: "percent" | "fixed"; value: number; discountAmount: number };
        subtotal: number;
        discount: number;
        total: number;
      }>("/api/coupons/validate", { code, productIds });
      setApplied({
        key: cartKey,
        code: data.coupon.code,
        type: data.coupon.type,
        value: data.coupon.value,
        subtotal: data.subtotal,
        discount: data.discount,
        total: data.total,
      });
      setCouponInput("");
      toast.success("Coupon applied", {
        description: `${data.coupon.code} saves you ${formatUsd(data.discount)} on this order.`,
      });
    } catch (error) {
      const message = getErrorMessage(error, "We couldn't apply that coupon.");
      setCouponError(message);
      toast.error("Coupon not applied", { description: message });
    } finally {
      setApplying(false);
    }
  };

  const handleRemoveCoupon = () => {
    setApplied(null);
    setCouponError("");
  };

  const handleCheckout = async () => {
    if (!isBuyer || productIds.length === 0) return;
    setCheckoutError(null);
    setPlacing(true);
    try {
      const { data } = await api.post<CheckoutResult>("/api/buyer/orders/checkout", {
        productIds,
        couponCode: activeCoupon?.code ?? null,
      });
      // The order now exists on the server, so the purchased items can leave the cart.
      removeMany(productIds);
      if (data.free) {
        router.push(`/payment/success?order_id=${encodeURIComponent(data.orderId)}`);
        return;
      }
      if (!data.url) {
        setPlacing(false);
        setCheckoutError({ code: "PAYMENT_INIT_FAILED", message: "The payment page could not be opened. Please try again." });
        return;
      }
      // Stripe Checkout is hosted on another origin — leave the SPA intentionally.
      window.location.assign(data.url);
    } catch (error) {
      setPlacing(false);
      const code = error instanceof ApiError ? error.code : "ERROR";
      const message = getErrorMessage(error, "We could not start checkout. Please try again.");
      if (code === "COUPON_INVALID" || code === "COUPON_EXPIRED" || code === "COUPON_EXHAUSTED" || code === "COUPON_INACTIVE" || code === "COUPON_ALREADY_USED" || code === "COUPON_MIN_ORDER") {
        setApplied(null);
      }
      setCheckoutError({ code, message });
      toast.error("Checkout not started", { description: message });
    }
  };

  if (loading) return <CheckoutSkeleton />;

  const paymentsNotConfigured = checkoutError?.code === "PAYMENTS_NOT_CONFIGURED";

  return (
    <>
      {/* Header band */}
      <section className="border-b border-line bg-surface/60">
        <div className="container-page py-8 md:py-10">
          <PageHeader
            eyebrow="Checkout"
            title={items.length > 0 ? "Review your cart" : "Your cart"}
            description="Digital products, delivered instantly. Prices, discounts and coupons are recalculated on the server before any payment is taken."
          />

          {/* Stepper */}
          <ol className="mt-7 flex flex-wrap items-center gap-x-2 gap-y-3" aria-label="Checkout steps">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              const state = index === 0 ? "current" : "upcoming";
              return (
                <li key={step.label} className="flex items-center gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider",
                      state === "current"
                        ? "border-ink bg-ink text-paper"
                        : "border-ink/15 bg-paper text-ink-muted",
                    )}
                    aria-current={state === "current" ? "step" : undefined}
                  >
                    <Icon className={cn("h-3.5 w-3.5", state === "current" ? "text-lime" : "")} aria-hidden="true" />
                    <span className="text-paper/50">{String(index + 1).padStart(2, "0")}</span>
                    {step.label}
                  </span>
                  {index < STEPS.length - 1 ? (
                    <span className="hidden h-px w-8 bg-ink/20 sm:block" aria-hidden="true" />
                  ) : null}
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <div className="container-page py-8 md:py-12">
        {items.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title="Your cart is empty"
            description="Browse the marketplace and add a template, UI kit, source code pack or design asset — it will show up here, ready for checkout."
            className="mx-auto max-w-xl"
            action={
              <>
                <Link href="/explore" className={buttonVariants({ variant: "primary", size: "lg" })}>
                  Explore products
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link href="/" className={buttonVariants({ variant: "secondary", size: "lg" })}>
                  Back to home
                </Link>
              </>
            }
          />
        ) : (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-10">
            {/* Cart items */}
            <section aria-labelledby="cart-items-heading" className="min-w-0">
              <div className="flex items-center justify-between gap-3">
                <h2 id="cart-items-heading" className="font-display text-xl font-bold tracking-tight text-ink">
                  {items.length} {items.length === 1 ? "item" : "items"} in your cart
                </h2>
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Qty locked at 1 · digital license
                </span>
              </div>

              <ul className="mt-4 space-y-3.5">
                {items.map((item) => (
                  <li key={item.productId} className="card-base flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                    <Link
                      href={`/products/${item.slug}`}
                      className="relative block h-24 w-full shrink-0 overflow-hidden rounded-xl border border-line bg-paper sm:w-32"
                      aria-label={`View ${item.name}`}
                    >
                      {item.thumbnail ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.thumbnail} alt={item.name} className="h-full w-full object-cover" loading="lazy" />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center font-mono text-[10px] uppercase tracking-widest text-ink-muted">
                          No preview
                        </span>
                      )}
                    </Link>

                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/products/${item.slug}`}
                        className="font-display text-[17px] font-bold leading-snug tracking-tight text-ink transition-colors hover:text-primary"
                      >
                        {item.name}
                      </Link>
                      <p className="mt-1 text-sm text-ink-muted">
                        by <span className="font-medium text-ink">{item.sellerName || "PixelMart Creator"}</span>
                      </p>
                      <div className="mt-2.5 flex flex-wrap items-baseline gap-2">
                        <span className="font-display text-xl font-bold leading-none tracking-tight text-ink">
                          {formatUsd(item.price)}
                        </span>
                        {item.regularPrice > item.price ? (
                          <span className="font-mono text-xs text-ink-muted line-through">{formatUsd(item.regularPrice)}</span>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                      <span className="inline-flex items-center gap-1 rounded-full border border-success/25 bg-success/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-success">
                        <Download className="h-3 w-3" aria-hidden="true" />
                        Instant delivery
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          removeItem(item.productId);
                          toast.success("Removed from cart", { description: item.name });
                        }}
                        aria-label={`Remove ${item.name} from cart`}
                        className="text-ink-muted hover:text-danger"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                        Remove
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <Link
                  href="/explore"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline"
                >
                  Keep browsing products
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <p className="text-xs leading-relaxed text-ink-muted">
                  Buying for the first time?{" "}
                  <Link href="/terms" className="font-medium text-primary underline-offset-4 hover:underline">
                    Read the license terms
                  </Link>
                  .
                </p>
              </div>

              {/* Role notices */}
              {!isBuyer && user ? (
                <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-ink/15 bg-paper px-4 py-3.5 text-sm text-ink-muted">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="leading-relaxed">
                    Purchasing is available to <strong className="font-semibold text-ink">buyer accounts</strong>. You&apos;re
                    signed in as a {user.role}. Your cart is saved in this browser if you switch accounts.
                  </span>
                </div>
              ) : null}
            </section>

            {/* Summary */}
            <aside className="lg:sticky lg:top-[92px] lg:h-fit">
              <div className="card-base p-5 sm:p-6">
                <h2 className="font-display text-xl font-bold tracking-tight text-ink">Order summary</h2>

                {/* Coupon */}
                <div className="mt-4">
                  {activeCoupon ? (
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-success/30 bg-success/10 px-3.5 py-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <TicketPercent className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                        <div className="min-w-0">
                          <p className="truncate font-mono text-sm font-bold tracking-wide text-ink">{activeCoupon.code}</p>
                          <p className="text-xs text-ink-muted">
                            {activeCoupon.type === "percent"
                              ? `${activeCoupon.value}% off applied`
                              : `${formatUsd(activeCoupon.value)} off applied`}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleRemoveCoupon}
                        aria-label={`Remove coupon ${activeCoupon.code}`}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-ink/15 bg-surface text-ink-muted transition-colors hover:border-ink hover:text-ink"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleApplyCoupon} noValidate>
                      <Label htmlFor="coupon-code">Coupon code</Label>
                      <div className="flex gap-2">
                        <Input
                          id="coupon-code"
                          name="couponCode"
                          placeholder="e.g. PIXEL10"
                          value={couponInput}
                          onChange={(event) => {
                            setCouponInput(event.target.value.toUpperCase());
                            if (couponError) setCouponError("");
                          }}
                          maxLength={24}
                          autoComplete="off"
                          spellCheck={false}
                          disabled={applying || placing}
                          aria-invalid={couponError ? true : undefined}
                          className="font-mono uppercase tracking-wide"
                        />
                        <Button type="submit" variant="secondary" size="md" loading={applying} disabled={placing} className="shrink-0">
                          Apply
                        </Button>
                      </div>
                      {couponError ? (
                        <p role="alert" className="mt-1.5 text-sm font-medium text-danger">
                          {couponError}
                        </p>
                      ) : applied && applied.key !== cartKey ? (
                        <p className="mt-1.5 text-xs leading-relaxed text-warning">
                          Your cart changed, so {applied.code} was cleared. Apply it again to refresh the discount.
                        </p>
                      ) : (
                        <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                          One coupon per order. Discounts are verified by the server at checkout.
                        </p>
                      )}
                    </form>
                  )}
                </div>

                {/* Totals */}
                <dl className="mt-5 space-y-2.5 border-t border-line pt-5 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-ink-muted">Subtotal</dt>
                    <dd className="font-mono font-semibold text-ink">{formatUsd(subtotal)}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-ink-muted">
                      Discount {activeCoupon ? <span className="font-mono text-[11px] text-success">({activeCoupon.code})</span> : null}
                    </dt>
                    <dd className={cn("font-mono font-semibold", discount > 0 ? "text-success" : "text-ink-muted")}>
                      {discount > 0 ? `−${formatUsd(discount)}` : "—"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-ink-muted">Delivery</dt>
                    <dd className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-success">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Instant · {formatUsd(0)}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3 border-t border-line pt-3.5">
                    <dt className="font-display text-lg font-bold tracking-tight text-ink">Total due today</dt>
                    <dd className="font-display text-2xl font-bold leading-none tracking-tight text-ink">{formatUsd(total)}</dd>
                  </div>
                </dl>
                <p className="mt-1.5 text-right font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                  {total === 0 ? "Fully discounted — no card needed" : "USD · one-time payment"}
                </p>

                {/* Errors */}
                {checkoutError ? (
                  <div
                    role="alert"
                    className={cn(
                      "mt-5 rounded-xl border px-3.5 py-3 text-sm",
                      paymentsNotConfigured
                        ? "border-warning/30 bg-warning/10 text-ink"
                        : "border-danger/30 bg-danger/10 text-danger",
                    )}
                  >
                    <p className="flex items-start gap-2 font-semibold">
                      <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="leading-snug">
                        {paymentsNotConfigured
                          ? "Card payments aren't configured yet"
                          : checkoutError.code === "ALREADY_OWNED"
                            ? "You already own these products"
                            : checkoutError.code === "TOTAL_TOO_SMALL"
                              ? "Order total is too small for card processing"
                              : "We couldn't start checkout"}
                      </span>
                    </p>
                    <p className="mt-1.5 pl-6 leading-relaxed">
                      {paymentsNotConfigured
                        ? `${checkoutError.message} Add Stripe test keys to the API environment to enable Stripe Checkout, or remove the items from your cart.`
                        : checkoutError.message}
                    </p>
                  </div>
                ) : null}

                {/* CTA */}
                <div className="mt-5">
                  {!user ? (
                    <>
                      <Link
                        href={`/login?redirect=${encodeURIComponent("/checkout")}`}
                        className={cn(buttonVariants({ variant: "primary", size: "lg" }), "w-full")}
                      >
                        <LogIn className="h-4 w-4" aria-hidden="true" />
                        Sign in to check out
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                      <p className="mt-2.5 text-center text-xs leading-relaxed text-ink-muted">
                        New to PixelMart?{" "}
                        <Link
                          href={`/register?redirect=${encodeURIComponent("/checkout")}`}
                          className="font-medium text-primary underline-offset-4 hover:underline"
                        >
                          Create a buyer account
                        </Link>{" "}
                        — your cart is kept while you sign in.
                      </p>
                    </>
                  ) : !isBuyer ? (
                    <Link
                      href={user.role === "admin" ? "/dashboard/admin" : "/dashboard/seller"}
                      className={cn(buttonVariants({ variant: "secondary", size: "lg" }), "w-full")}
                    >
                      Go to your dashboard
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  ) : (
                    <>
                      <Button variant="primary" size="lg" className="w-full" loading={placing} onClick={handleCheckout}>
                        {!placing ? (
                          total === 0 ? (
                            <Zap className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <LockKeyhole className="h-4 w-4" aria-hidden="true" />
                          )
                        ) : null}
                        {placing ? "Starting secure checkout…" : total === 0 ? "Claim for free" : `Pay ${formatUsd(total)} securely`}
                        {!placing ? <ArrowRight className="h-4 w-4" aria-hidden="true" /> : null}
                      </Button>
                      <p className="mt-2.5 flex items-start justify-center gap-1.5 text-center text-xs leading-relaxed text-ink-muted">
                        <LockKeyhole className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        {total === 0
                          ? "This order is fully covered by your coupon — it unlocks instantly."
                          : "You'll be redirected to Stripe's hosted checkout. Card details never touch PixelMart."}
                      </p>
                    </>
                  )}
                </div>

                <ul className="mt-5 space-y-2.5 border-t border-line pt-5 text-sm text-ink-muted">
                  <li className="flex items-start gap-2.5">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                    Orders are marked paid only after Stripe confirms the payment.
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Download className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    Files unlock in your buyer library immediately after payment.
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
                    Private files, signed download links that expire after 5 minutes.
                  </li>
                </ul>
              </div>
            </aside>
          </div>
        )}
      </div>
    </>
  );
}
