"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Eye, ReceiptText, Search, ShieldCheck } from "lucide-react";
import type { Meta, Order, OrderStatus, Payment } from "@/lib/types";
import { api, withQuery } from "@/lib/api";
import { formatDateTime, formatNumber, formatUsd } from "@/lib/format";
import { getErrorMessage } from "@/lib/utils";
import { DashboardHeading } from "@/components/dashboard/page-heading";
import { DashboardError, DetailRow, Thumb } from "@/components/dashboard/feedback";
import { FilterBar, TableCard, TBody, Td, Th, THead, TableEmpty, Tr } from "@/components/dashboard/table";
import { Pagination } from "@/components/shared/pagination";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Skeleton, TableSkeleton } from "@/components/ui/skeleton";

const PAGE_LIMIT = 10;

const STATUS_OPTIONS: { value: "" | OrderStatus; label: string }[] = [
  { value: "", label: "All statuses" },
  { value: "paid", label: "Paid" },
  { value: "pending", label: "Pending" },
  { value: "failed", label: "Failed" },
  { value: "cancelled", label: "Cancelled" },
];

interface OrderDetailPayload {
  order: Order;
  payment: Payment | null;
}

function DetailSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading order details">
      <Skeleton className="h-20 w-full rounded-xl" />
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-2">
          {[0, 1, 2, 3, 4].map((index) => (
            <Skeleton key={index} className="h-7 w-full" />
          ))}
        </div>
        <div className="space-y-2">
          {[0, 1, 2, 3, 4].map((index) => (
            <Skeleton key={index} className="h-7 w-full" />
          ))}
        </div>
      </div>
      <Skeleton className="h-28 w-full rounded-xl" />
    </div>
  );
}

export default function AdminOrdersPage() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"" | OrderStatus>("");
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<Order[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [detail, setDetail] = useState<OrderDetailPayload | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      const next = searchInput.trim();
      if (next !== search) {
        setSearch(next);
        setPage(1);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput, search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data, meta: responseMeta } = await api.get<Order[]>(
        withQuery("/api/admin/orders", {
          search: search || undefined,
          status: status || undefined,
          page,
          limit: PAGE_LIMIT,
        }),
      );
      setItems(Array.isArray(data) ? data : []);
      setMeta(responseMeta ?? null);
    } catch (err) {
      setError(getErrorMessage(err, "We could not load orders."));
    } finally {
      setLoading(false);
      setLoaded(true);
    }
  }, [search, status, page]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const loadDetail = useCallback(async (id: string) => {
    setDetailLoading(true);
    setDetailError("");
    try {
      const { data } = await api.get<OrderDetailPayload>(`/api/admin/orders/${id}`);
      setDetail(data);
    } catch (err) {
      setDetailError(getErrorMessage(err, "We could not load this order."));
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const openDetail = (order: Order) => {
    setDetailId(order.id);
    setDetail(null);
    setDetailError("");
    setDetailOpen(true);
    void loadDetail(order.id);
  };

  const closeDetail = () => {
    setDetailOpen(false);
  };

  const hasFilters = Boolean(status || searchInput.trim());

  const clearFilters = () => {
    setStatus("");
    setSearchInput("");
    setSearch("");
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <DashboardHeading
        title="Orders"
        description="Every checkout on PixelMart, newest first. This is a monitoring view — admins can't mark an order as paid or change its status. Only a verified Stripe payment updates an order."
      />

      <FilterBar>
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search order #, buyer name or email…"
            aria-label="Search orders"
            className="pl-10"
          />
        </div>
        <div className="w-full sm:w-44">
          <Select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as "" | OrderStatus);
              setPage(1);
            }}
            aria-label="Filter orders by status"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value || "all"} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>
        {hasFilters ? (
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            Clear filters
          </Button>
        ) : null}
        <p className="text-sm text-ink-muted sm:ml-auto" aria-live="polite">
          {meta ? (
            <>
              <span className="font-mono font-semibold text-ink">{meta.total}</span> order{meta.total === 1 ? "" : "s"}
              {status ? ` · ${STATUS_OPTIONS.find((option) => option.value === status)?.label.toLowerCase()}` : ""}
              {search ? ` · matching “${search}”` : ""}
            </>
          ) : (
            "Loading orders…"
          )}
        </p>
      </FilterBar>

      {error && items.length === 0 && !loading ? (
        <DashboardError
          title="We couldn't load orders"
          message={error}
          onRetry={() => setReloadKey((value) => value + 1)}
          retrying={loading}
        />
      ) : !loaded ? (
        <TableSkeleton rows={6} />
      ) : (
        <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
          <TableCard
            footer={
              meta && meta.totalPages > 1 ? <Pagination meta={meta} onPageChange={setPage} className="pt-0" /> : undefined
            }
          >
            <THead>
              <Th>Order</Th>
              <Th>Buyer</Th>
              <Th>Items</Th>
              <Th className="text-right">Total</Th>
              <Th>Status</Th>
              <Th>Placed</Th>
              <Th className="text-right">Actions</Th>
            </THead>
            <TBody>
              {items.length === 0 ? (
                <TableEmpty colSpan={7}>
                  <div className="mx-auto flex max-w-sm flex-col items-center gap-2">
                    <ReceiptText className="h-6 w-6 text-ink-muted" aria-hidden="true" />
                    <p className="font-medium text-ink">
                      {hasFilters ? "No orders match these filters" : "No orders yet"}
                    </p>
                    <p className="text-sm text-ink-muted">
                      {hasFilters
                        ? "Try a different status or search term."
                        : "Orders appear here as soon as buyers start checking out."}
                    </p>
                    {hasFilters ? (
                      <Button variant="secondary" size="sm" className="mt-1" onClick={clearFilters}>
                        Clear filters
                      </Button>
                    ) : null}
                  </div>
                </TableEmpty>
              ) : (
                items.map((order) => {
                  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
                  const firstItem = order.items[0];
                  return (
                    <Tr key={order.id}>
                      <Td>
                        <span className="font-mono text-xs font-semibold text-ink">{order.orderNumber}</span>
                        {order.coupon?.code ? (
                          <p className="mt-0.5">
                            <span className="inline-flex items-center rounded-full border border-ink/15 bg-paper px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                              {order.coupon.code}
                            </span>
                          </p>
                        ) : null}
                      </Td>
                      <Td>
                        <p className="max-w-[170px] truncate text-sm font-medium text-ink">
                          {order.buyer?.name || "Guest buyer"}
                        </p>
                        {order.buyer?.email ? (
                          <p className="max-w-[200px] truncate font-mono text-[11px] text-ink-muted">{order.buyer.email}</p>
                        ) : null}
                      </Td>
                      <Td>
                        <p className="max-w-[200px] truncate text-sm text-ink">{firstItem?.name || "—"}</p>
                        <p className="font-mono text-[11px] text-ink-muted">
                          {formatNumber(itemCount)} item{itemCount === 1 ? "" : "s"}
                          {order.items.length > 1 ? ` · ${order.items.length} products` : ""}
                        </p>
                      </Td>
                      <Td className="text-right">
                        <span className="font-mono text-sm font-semibold text-ink">{formatUsd(order.total)}</span>
                        {order.discount > 0 ? (
                          <p className="font-mono text-[10px] text-success">−{formatUsd(order.discount)}</p>
                        ) : null}
                      </Td>
                      <Td>
                        <StatusBadge status={order.status} />
                      </Td>
                      <Td>
                        <span className="whitespace-nowrap font-mono text-xs text-ink-muted">
                          {formatDateTime(order.createdAt)}
                        </span>
                      </Td>
                      <Td className="text-right">
                        <Button variant="secondary" size="sm" onClick={() => openDetail(order)} aria-label={`View order ${order.orderNumber}`}>
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          View
                        </Button>
                      </Td>
                    </Tr>
                  );
                })
              )}
            </TBody>
          </TableCard>
        </div>
      )}

      <p className="flex items-start gap-2 px-1 text-xs leading-relaxed text-ink-muted">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Payment status is driven exclusively by Stripe: the checkout webhook and the server-side verification call are
        the only things that can mark an order paid. Need the money side? Open{" "}
        <Link href="/dashboard/admin/payments" className="font-medium text-primary underline-offset-4 hover:underline">
          Payments
        </Link>
        .
      </p>

      {/* ── Order detail modal ───────────────────────────────────────── */}
      <Modal
        open={detailOpen}
        onClose={closeDetail}
        title={detail ? `Order ${detail.order.orderNumber}` : "Order details"}
        description={detail ? `Placed ${formatDateTime(detail.order.createdAt)}` : undefined}
        size="xl"
      >
        {detailLoading ? (
          <DetailSkeleton />
        ) : detailError ? (
          <div className="flex flex-col items-center px-4 py-10 text-center">
            <p className="font-medium text-ink">We couldn&apos;t load this order</p>
            <p className="mt-1 max-w-sm text-sm text-ink-muted">{detailError}</p>
            {detailId ? (
              <Button variant="secondary" size="sm" className="mt-4" onClick={() => void loadDetail(detailId)}>
                Try again
              </Button>
            ) : null}
          </div>
        ) : detail ? (
          <div className="space-y-5">
            {/* Summary strip */}
            <div className="flex flex-col gap-4 rounded-xl border border-line bg-paper/60 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">Order total</p>
                <p className="mt-1 font-display text-3xl font-bold leading-none tracking-tight text-ink">
                  {formatUsd(detail.order.total)}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <StatusBadge status={detail.order.status} />
                  {detail.order.paymentStatus ? (
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                      payment: {detail.order.paymentStatus}
                    </span>
                  ) : null}
                </div>
              </div>
              <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:text-right">
                <dt className="text-ink-muted">Subtotal</dt>
                <dd className="font-mono text-ink">{formatUsd(detail.order.subtotal)}</dd>
                <dt className="text-ink-muted">Discount</dt>
                <dd className="font-mono text-success">
                  {detail.order.discount > 0 ? `−${formatUsd(detail.order.discount)}` : "—"}
                </dd>
                <dt className="text-ink-muted">Total</dt>
                <dd className="font-mono font-semibold text-ink">{formatUsd(detail.order.total)}</dd>
              </dl>
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              <div>
                <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                  Order information
                </h3>
                <dl className="mt-2">
                  <DetailRow label="Order number">
                    <span className="font-mono text-xs">{detail.order.orderNumber}</span>
                  </DetailRow>
                  <DetailRow label="Buyer">{detail.order.buyer?.name || "Guest buyer"}</DetailRow>
                  <DetailRow label="Buyer email">
                    <span className="font-mono text-xs">{detail.order.buyer?.email || "—"}</span>
                  </DetailRow>
                  <DetailRow label="Buyer account">
                    {detail.order.buyer?.id ? (
                      <Link
                        href={`/dashboard/admin/users/${detail.order.buyer.id}`}
                        className="font-semibold text-primary underline-offset-4 hover:underline"
                      >
                        View account
                      </Link>
                    ) : (
                      "—"
                    )}
                  </DetailRow>
                  <DetailRow label="Placed">{formatDateTime(detail.order.createdAt)}</DetailRow>
                  <DetailRow label="Paid">
                    {detail.order.paidAt ? formatDateTime(detail.order.paidAt) : "Not paid"}
                  </DetailRow>
                  <DetailRow label="Coupon">
                    {detail.order.coupon ? (
                      <span className="font-mono text-xs">
                        {detail.order.coupon.code} (−{formatUsd(detail.order.coupon.discountAmount)})
                      </span>
                    ) : (
                      "None"
                    )}
                  </DetailRow>
                  <DetailRow label="Currency">{detail.order.currency?.toUpperCase() || "USD"}</DetailRow>
                </dl>
              </div>

              <div>
                <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                  Payment
                </h3>
                {detail.payment ? (
                  <dl className="mt-2">
                    <DetailRow label="Payment status">
                      <StatusBadge status={detail.payment.status} />
                    </DetailRow>
                    <DetailRow label="Gateway">{detail.payment.gateway || "stripe"}</DetailRow>
                    <DetailRow label="Transaction">
                      <span className="break-all font-mono text-xs">{detail.payment.transactionId}</span>
                    </DetailRow>
                    <DetailRow label="Amount">
                      <span className="font-mono text-xs">{formatUsd(detail.payment.amount)}</span>
                    </DetailRow>
                    <DetailRow label="Validated">
                      {detail.payment.validationDate ? formatDateTime(detail.payment.validationDate) : "Not validated"}
                    </DetailRow>
                    <DetailRow label="Card">
                      {detail.payment.gatewayRef?.cardBrand
                        ? `${detail.payment.gatewayRef.cardBrand} •••• ${detail.payment.gatewayRef.cardLast4 || "????"}`
                        : detail.payment.gatewayRef?.paymentMethodType || "—"}
                    </DetailRow>
                    <DetailRow label="Verified via">
                      <span className="font-mono text-xs">{detail.payment.gatewayRef?.verifiedVia || "—"}</span>
                    </DetailRow>
                    <DetailRow label="Receipt">
                      {detail.payment.gatewayRef?.receiptUrl ? (
                        <a
                          href={detail.payment.gatewayRef.receiptUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-primary underline-offset-4 hover:underline"
                        >
                          Open Stripe receipt
                        </a>
                      ) : (
                        "—"
                      )}
                    </DetailRow>
                    <DetailRow label="Mode">
                      {detail.payment.gatewayRef?.livemode ? "Live" : "Test"}
                    </DetailRow>
                  </dl>
                ) : (
                  <div className="mt-2 rounded-xl border border-ink/10 bg-paper px-4 py-4 text-sm leading-relaxed text-ink-muted">
                    No payment record exists for this order yet. A payment is created when the buyer starts Stripe
                    checkout.
                  </div>
                )}
              </div>
            </div>

            {/* Items */}
            <div>
              <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                Items ({detail.order.items.length})
              </h3>
              <ul className="mt-2 divide-y divide-line overflow-hidden rounded-xl border border-line">
                {detail.order.items.map((item) => (
                  <li key={`${item.productId}-${item.sellerId}`} className="flex items-center gap-3 bg-surface px-4 py-3">
                    <Thumb src={item.thumbnail} alt={item.name} className="h-12 w-14" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-[15px] font-bold leading-snug tracking-tight text-ink">
                        {item.name}
                      </p>
                      <p className="mt-0.5 truncate font-mono text-[11px] text-ink-muted">
                        {item.sellerName || "PixelMart creator"} · {formatUsd(item.unitPrice)} × {item.quantity}
                        {item.regularPrice > item.unitPrice ? (
                          <span className="ml-1.5 line-through">{formatUsd(item.regularPrice)}</span>
                        ) : null}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-sm font-semibold text-ink">
                      {formatUsd(item.lineTotal)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <p className="rounded-xl border border-ink/10 bg-paper px-4 py-3 text-xs leading-relaxed text-ink-muted">
              Read-only monitoring view. To resolve a payment question, check the matching record under{" "}
              <Link
                href="/dashboard/admin/payments"
                className="font-medium text-primary underline-offset-4 hover:underline"
                onClick={closeDetail}
              >
                Payments
              </Link>{" "}
              or the Stripe dashboard. No admin action can mark this order paid.
            </p>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
