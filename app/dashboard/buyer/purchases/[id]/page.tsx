"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  CreditCard,
  Download,
  ExternalLink,
  PackageX,
  ReceiptText,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import type { Order, Payment } from "@/lib/types";
import { ApiError, api } from "@/lib/api";
import { formatDateTime, formatUsd } from "@/lib/format";
import { DashboardHeading } from "@/components/dashboard/page-heading";
import { DashboardError, DetailRow, Panel, Thumb } from "@/components/dashboard/feedback";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/ui/badge";
import { DownloadButton } from "@/components/products/download-button";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

function DetailSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading order">
      <Skeleton className="h-4 w-36" />
      <Skeleton className="h-9 w-72 max-w-full" />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="card-base space-y-4 p-5">
          <Skeleton className="h-5 w-36" />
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
        <div className="card-base space-y-3 p-5">
          <Skeleton className="h-5 w-36" />
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} className="h-8 w-full" />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function BuyerPurchaseDetailPage() {
  const params = useParams<{ id: string }>();
  const id = decodeURIComponent(String(params?.id || ""));

  const [order, setOrder] = useState<Order | null>(null);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    setNotFound(false);
    try {
      const { data } = await api.get<{ order: Order; payment: Payment | null }>(`/api/buyer/orders/${encodeURIComponent(id)}`);
      setOrder(data.order);
      setPayment(data.payment);
    } catch (err) {
      setOrder(null);
      setPayment(null);
      if (err instanceof ApiError && (err.status === 404 || err.status === 400)) setNotFound(true);
      else setError(err instanceof Error ? err.message : "");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  if (loading && !order) return <DetailSkeleton />;

  if (notFound) {
    return (
      <div className="space-y-6">
        <Link
          href="/dashboard/buyer/purchases"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to purchases
        </Link>
        <EmptyState
          icon={PackageX}
          title="Order not found"
          description="This order doesn't exist or belongs to a different account. Only the buyer who placed an order can view its receipt."
          action={
            <Link href="/dashboard/buyer/purchases" className={buttonVariants({ variant: "primary", size: "md" })}>
              View my purchases
            </Link>
          }
        />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="space-y-6">
        <Link
          href="/dashboard/buyer/purchases"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to purchases
        </Link>
        <DashboardError
          title="We couldn't load this order"
          message={error || "Something went wrong while fetching the order."}
          onRetry={() => setReloadKey((value) => value + 1)}
          retrying={loading}
        />
      </div>
    );
  }

  const isPaid = order.status === "paid";

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/buyer/purchases"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to purchases
      </Link>

      <DashboardHeading
        title={`Order ${order.orderNumber}`}
        description={`Placed ${formatDateTime(order.createdAt)}${order.paidAt ? ` · paid ${formatDateTime(order.paidAt)}` : ""}`}
        actions={
          <>
            <StatusBadge status={order.status} className="px-3 py-1 text-xs" />
            <Button variant="secondary" size="md" onClick={() => setReloadKey((value) => value + 1)} loading={loading}>
              {!loading ? <RefreshCw className="h-4 w-4" aria-hidden="true" /> : null}
              Refresh
            </Button>
          </>
        }
      />

      {/* Status banner */}
      {isPaid ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-success/30 bg-success/10 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
            <div>
              <p className="font-semibold text-ink">Payment verified — your files are unlocked.</p>
              <p className="mt-0.5 text-sm leading-relaxed text-ink-muted">
                Download each product below, or find them any time in your buyer library.
              </p>
            </div>
          </div>
          <Link href="/dashboard/buyer" className={buttonVariants({ variant: "lime", size: "md" })}>
            <Download className="h-4 w-4" aria-hidden="true" />
            Open library
          </Link>
        </div>
      ) : order.status === "pending" ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-warning/30 bg-warning/10 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-start gap-3">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden="true" />
            <div>
              <p className="font-semibold text-ink">Waiting for payment confirmation.</p>
              <p className="mt-0.5 text-sm leading-relaxed text-ink-muted">
                Orders are marked paid only after Stripe confirms the payment. If you completed checkout, refresh in a
                moment — otherwise return to your cart to finish paying.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Link href="/checkout" className={buttonVariants({ variant: "primary", size: "md" })}>
              Back to cart
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3 rounded-2xl border border-ink/15 bg-paper p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-start gap-3">
            <ShoppingBag className="mt-0.5 h-5 w-5 shrink-0 text-ink-muted" aria-hidden="true" />
            <div>
              <p className="font-semibold text-ink">
                {order.status === "failed" ? "This payment did not go through." : "This checkout was cancelled."}
              </p>
              <p className="mt-0.5 text-sm leading-relaxed text-ink-muted">
                No charge was captured for this order. You can start a fresh checkout whenever you&apos;re ready.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Link href="/checkout" className={buttonVariants({ variant: "primary", size: "md" })}>
              Go to cart
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/explore" className={buttonVariants({ variant: "secondary", size: "md" })}>
              Explore
            </Link>
          </div>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        {/* Items */}
        <div className="space-y-6">
          <Panel title="Items in this order" description={`${order.items.length} digital ${order.items.length === 1 ? "product" : "products"}`} bodyClassName="p-0">
            <ul className="divide-y divide-line">
              {order.items.map((item) => (
                <li key={item.productId} className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-4">
                    <Thumb src={item.thumbnail} alt={item.name} className="h-16 w-20" />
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
                        {formatUsd(item.unitPrice)} × {item.quantity}
                        {item.unitPrice < item.regularPrice ? (
                          <span className="ml-2 line-through">{formatUsd(item.regularPrice)}</span>
                        ) : null}
                        <span className="ml-2 font-semibold text-ink">= {formatUsd(item.lineTotal)}</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Link
                      href={`/products/${item.slug}`}
                      className={buttonVariants({ variant: "ghost", size: "sm" })}
                      aria-label={`View ${item.name}`}
                    >
                      View
                    </Link>
                    {isPaid ? (
                      <DownloadButton productId={item.productId} label="Download" variant="lime" size="sm" />
                    ) : (
                      <span className="inline-flex h-9 items-center rounded-[10px] border border-ink/15 bg-paper px-3.5 text-xs font-medium text-ink-muted">
                        Locked until paid
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>

            {/* Totals */}
            <div className="border-t border-line bg-paper/60 px-5 py-4">
              <dl className="ml-auto max-w-xs space-y-2 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-ink-muted">Subtotal</dt>
                  <dd className="font-mono font-semibold text-ink">{formatUsd(order.subtotal)}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-ink-muted">
                    Discount{" "}
                    {order.coupon ? <span className="font-mono text-[11px] text-success">({order.coupon.code})</span> : null}
                  </dt>
                  <dd className={order.discount > 0 ? "font-mono font-semibold text-success" : "font-mono text-ink-muted"}>
                    {order.discount > 0 ? `−${formatUsd(order.discount)}` : "—"}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 border-t border-line pt-2.5">
                  <dt className="font-display text-base font-bold tracking-tight text-ink">Total</dt>
                  <dd className="font-display text-xl font-bold leading-none tracking-tight text-ink">{formatUsd(order.total)}</dd>
                </div>
              </dl>
            </div>
          </Panel>
        </div>

        {/* Payment */}
        <div className="space-y-6">
          <Panel title="Payment" description="Verified server-side with Stripe.">
            <dl>
              <DetailRow label="Order status">
                <StatusBadge status={order.status} />
              </DetailRow>
              <DetailRow label="Payment status">
                <StatusBadge status={payment?.status || order.paymentStatus || order.status} />
              </DetailRow>
              <DetailRow label="Amount">
                <span className="font-mono">{formatUsd(payment?.amount ?? order.total)}</span>
              </DetailRow>
              <DetailRow label="Currency">
                <span className="font-mono uppercase">{(payment?.currency || order.currency || "usd").toUpperCase()}</span>
              </DetailRow>
              {order.paidAt ? (
                <DetailRow label="Paid at">
                  <span className="font-mono text-xs">{formatDateTime(order.paidAt)}</span>
                </DetailRow>
              ) : null}
              {payment?.gatewayRef?.cardBrand || payment?.gatewayRef?.cardLast4 ? (
                <DetailRow label="Method">
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs">
                    <CreditCard className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                    {payment.gatewayRef.cardBrand ? payment.gatewayRef.cardBrand.toUpperCase() : "CARD"}
                    {payment.gatewayRef.cardLast4 ? ` •••• ${payment.gatewayRef.cardLast4}` : ""}
                  </span>
                </DetailRow>
              ) : null}
              {payment?.transactionId ? (
                <DetailRow label="Transaction">
                  <span className="block max-w-[190px] truncate font-mono text-xs" title={payment.transactionId}>
                    {payment.transactionId}
                  </span>
                </DetailRow>
              ) : null}
              {payment?.gatewayRef?.receiptUrl ? (
                <DetailRow label="Stripe receipt">
                  <a
                    href={payment.gatewayRef.receiptUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary underline-offset-4 hover:underline"
                  >
                    View receipt
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </DetailRow>
              ) : null}
            </dl>
          </Panel>

          <Panel title="Order info">
            <dl>
              <DetailRow label="Order number">
                <span className="font-mono text-xs">{order.orderNumber}</span>
              </DetailRow>
              <DetailRow label="Placed">
                <span className="font-mono text-xs">{formatDateTime(order.createdAt)}</span>
              </DetailRow>
              <DetailRow label="Last updated">
                <span className="font-mono text-xs">{formatDateTime(order.updatedAt)}</span>
              </DetailRow>
              {order.coupon ? (
                <DetailRow label="Coupon">
                  <span className="font-mono text-xs">
                    {order.coupon.code} ({order.coupon.type === "percent" ? `${order.coupon.value}%` : formatUsd(order.coupon.value)})
                  </span>
                </DetailRow>
              ) : null}
            </dl>
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-ink/10 bg-paper px-3.5 py-3 text-xs leading-relaxed text-ink-muted">
              <ReceiptText className="mt-0.5 h-4 w-4 shrink-0 text-ink" aria-hidden="true" />
              Need help with this order? Include the order number when you{" "}
              <Link href="/contact" className="font-medium text-primary underline-offset-4 hover:underline">
                contact support
              </Link>
              .
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
