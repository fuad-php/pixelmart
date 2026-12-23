"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CreditCard, Eye, Search, ShieldCheck } from "lucide-react";
import type { Meta, Payment, PaymentStatus } from "@/lib/types";
import { api, withQuery } from "@/lib/api";
import { formatDateTime, formatUsd } from "@/lib/format";
import { getErrorMessage } from "@/lib/utils";
import { DashboardHeading } from "@/components/dashboard/page-heading";
import { DashboardError, DetailRow } from "@/components/dashboard/feedback";
import { FilterBar, TableCard, TBody, Td, Th, THead, TableEmpty, Tr } from "@/components/dashboard/table";
import { Pagination } from "@/components/shared/pagination";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Skeleton, TableSkeleton } from "@/components/ui/skeleton";

const PAGE_LIMIT = 10;

const STATUS_OPTIONS: { value: "" | PaymentStatus; label: string }[] = [
  { value: "", label: "All statuses" },
  { value: "paid", label: "Paid" },
  { value: "pending", label: "Pending" },
  { value: "failed", label: "Failed" },
  { value: "cancelled", label: "Cancelled" },
];

function cardLabel(payment: Payment) {
  const ref = payment.gatewayRef;
  if (!ref) return "—";
  if (ref.cardBrand) return `${ref.cardBrand.charAt(0).toUpperCase()}${ref.cardBrand.slice(1)} •••• ${ref.cardLast4 || "????"}`;
  if (ref.paymentMethodType) return ref.paymentMethodType.replace(/_/g, " ");
  return "—";
}

function DetailSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading payment details">
      <Skeleton className="h-20 w-full rounded-xl" />
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-2">
          {[0, 1, 2, 3, 4].map((index) => (
            <Skeleton key={index} className="h-7 w-full" />
          ))}
        </div>
        <div className="space-y-2">
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <Skeleton key={index} className="h-7 w-full" />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function AdminPaymentsPage() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"" | PaymentStatus>("");
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<Payment[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [detail, setDetail] = useState<Payment | null>(null);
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
      const { data, meta: responseMeta } = await api.get<Payment[]>(
        withQuery("/api/admin/payments", {
          search: search || undefined,
          status: status || undefined,
          page,
          limit: PAGE_LIMIT,
        }),
      );
      setItems(Array.isArray(data) ? data : []);
      setMeta(responseMeta ?? null);
    } catch (err) {
      setError(getErrorMessage(err, "We could not load payments."));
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
      const { data } = await api.get<Payment>(`/api/admin/payments/${id}`);
      setDetail(data);
    } catch (err) {
      setDetailError(getErrorMessage(err, "We could not load this payment."));
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const openDetail = (payment: Payment) => {
    setDetailId(payment.id);
    setDetail(payment);
    setDetailError("");
    setDetailOpen(true);
    void loadDetail(payment.id);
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
        title="Payments"
        description="Stripe payment records for every checkout attempt, with the sanitized gateway references we store. Secret keys and full card details are never saved or shown here."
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
            placeholder="Search transaction or order #…"
            aria-label="Search payments"
            className="pl-10"
          />
        </div>
        <div className="w-full sm:w-44">
          <Select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as "" | PaymentStatus);
              setPage(1);
            }}
            aria-label="Filter payments by status"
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
              <span className="font-mono font-semibold text-ink">{meta.total}</span> payment{meta.total === 1 ? "" : "s"}
              {status ? ` · ${STATUS_OPTIONS.find((option) => option.value === status)?.label.toLowerCase()}` : ""}
              {search ? ` · matching “${search}”` : ""}
            </>
          ) : (
            "Loading payments…"
          )}
        </p>
      </FilterBar>

      {error && items.length === 0 && !loading ? (
        <DashboardError
          title="We couldn't load payments"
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
              <Th>Transaction</Th>
              <Th>Order</Th>
              <Th>Buyer</Th>
              <Th>Method</Th>
              <Th className="text-right">Amount</Th>
              <Th>Status</Th>
              <Th>Created</Th>
              <Th className="text-right">Actions</Th>
            </THead>
            <TBody>
              {items.length === 0 ? (
                <TableEmpty colSpan={8}>
                  <div className="mx-auto flex max-w-sm flex-col items-center gap-2">
                    <CreditCard className="h-6 w-6 text-ink-muted" aria-hidden="true" />
                    <p className="font-medium text-ink">
                      {hasFilters ? "No payments match these filters" : "No payments yet"}
                    </p>
                    <p className="text-sm text-ink-muted">
                      {hasFilters
                        ? "Try a different status or search term."
                        : "Payment attempts appear here as soon as buyers start Stripe checkout."}
                    </p>
                    {hasFilters ? (
                      <Button variant="secondary" size="sm" className="mt-1" onClick={clearFilters}>
                        Clear filters
                      </Button>
                    ) : null}
                  </div>
                </TableEmpty>
              ) : (
                items.map((payment) => (
                  <Tr key={payment.id}>
                    <Td>
                      <span className="block max-w-[170px] truncate font-mono text-xs font-semibold text-ink" title={payment.transactionId}>
                        {payment.transactionId}
                      </span>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                        {payment.gateway || "stripe"}
                      </p>
                    </Td>
                    <Td>
                      <span className="font-mono text-xs text-ink">{payment.orderNumber || "—"}</span>
                    </Td>
                    <Td>
                      <p className="max-w-[160px] truncate text-sm font-medium text-ink">
                        {payment.buyer?.name || "Guest buyer"}
                      </p>
                      {payment.buyer?.email ? (
                        <p className="max-w-[190px] truncate font-mono text-[11px] text-ink-muted">{payment.buyer.email}</p>
                      ) : null}
                    </Td>
                    <Td>
                      <span className="whitespace-nowrap text-sm capitalize text-ink">{cardLabel(payment)}</span>
                    </Td>
                    <Td className="text-right">
                      <span className="font-mono text-sm font-semibold text-ink">{formatUsd(payment.amount)}</span>
                    </Td>
                    <Td>
                      <StatusBadge status={payment.status} />
                    </Td>
                    <Td>
                      <span className="whitespace-nowrap font-mono text-xs text-ink-muted">
                        {formatDateTime(payment.createdAt)}
                      </span>
                    </Td>
                    <Td className="text-right">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => openDetail(payment)}
                        aria-label={`View payment ${payment.transactionId}`}
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        View
                      </Button>
                    </Td>
                  </Tr>
                ))
              )}
            </TBody>
          </TableCard>
        </div>
      )}

      <p className="flex items-start gap-2 px-1 text-xs leading-relaxed text-ink-muted">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Only verified payments count toward revenue and seller earnings. Payment status changes come from Stripe&apos;s
        webhook and the server-side verification endpoint — never from an admin action. See{" "}
        <Link href="/dashboard/admin/orders" className="font-medium text-primary underline-offset-4 hover:underline">
          Orders
        </Link>{" "}
        for the line items behind each payment.
      </p>

      {/* ── Payment detail modal ─────────────────────────────────────── */}
      <Modal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        title="Payment details"
        description={detail ? `Transaction ${detail.transactionId}` : undefined}
        size="lg"
      >
        {detailLoading && !detail ? (
          <DetailSkeleton />
        ) : detailError && !detail ? (
          <div className="flex flex-col items-center px-4 py-10 text-center">
            <p className="font-medium text-ink">We couldn&apos;t load this payment</p>
            <p className="mt-1 max-w-sm text-sm text-ink-muted">{detailError}</p>
            {detailId ? (
              <Button variant="secondary" size="sm" className="mt-4" onClick={() => void loadDetail(detailId)}>
                Try again
              </Button>
            ) : null}
          </div>
        ) : detail ? (
          <div className="space-y-5">
            <div className="flex flex-col gap-4 rounded-xl border border-line bg-paper/60 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">Amount</p>
                <p className="mt-1 font-display text-3xl font-bold leading-none tracking-tight text-ink">
                  {formatUsd(detail.amount)}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <StatusBadge status={detail.status} />
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                    {detail.currency?.toUpperCase() || "USD"} · {detail.gateway || "stripe"}
                  </span>
                </div>
              </div>
              {detail.gatewayRef?.receiptUrl ? (
                <a
                  href={detail.gatewayRef.receiptUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-[10px] border border-ink bg-surface px-4 text-sm font-semibold text-ink shadow-hard transition-all hover:-translate-x-px hover:-translate-y-px hover:shadow-hard-lg"
                >
                  Open Stripe receipt
                </a>
              ) : null}
            </div>

            {detailError ? (
              <p className="rounded-xl border border-warning/30 bg-warning/10 px-4 py-2.5 text-xs leading-relaxed text-ink">
                Showing cached details — we couldn&apos;t refresh this record from the server: {detailError}
              </p>
            ) : null}

            <div className="grid gap-5 lg:grid-cols-2">
              <div>
                <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                  Payment
                </h3>
                <dl className="mt-2">
                  <DetailRow label="Status">
                    <StatusBadge status={detail.status} />
                  </DetailRow>
                  <DetailRow label="Amount">
                    <span className="font-mono text-xs">{formatUsd(detail.amount)}</span>
                  </DetailRow>
                  <DetailRow label="Currency">{detail.currency?.toUpperCase() || "USD"}</DetailRow>
                  <DetailRow label="Gateway">{detail.gateway || "stripe"}</DetailRow>
                  <DetailRow label="Transaction ID">
                    <span className="break-all font-mono text-xs">{detail.transactionId}</span>
                  </DetailRow>
                  <DetailRow label="Created">{formatDateTime(detail.createdAt)}</DetailRow>
                  <DetailRow label="Validated">
                    {detail.validationDate ? formatDateTime(detail.validationDate) : "Not validated yet"}
                  </DetailRow>
                </dl>
              </div>

              <div>
                <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                  Buyer &amp; order
                </h3>
                <dl className="mt-2">
                  <DetailRow label="Buyer">{detail.buyer?.name || "Guest buyer"}</DetailRow>
                  <DetailRow label="Buyer email">
                    <span className="font-mono text-xs">{detail.buyer?.email || "—"}</span>
                  </DetailRow>
                  <DetailRow label="Order number">
                    <span className="font-mono text-xs">{detail.orderNumber || "—"}</span>
                  </DetailRow>
                  <DetailRow label="Payment method">
                    <span className="capitalize">{cardLabel(detail)}</span>
                  </DetailRow>
                  <DetailRow label="Payment intent">
                    <span className="break-all font-mono text-xs">{detail.gatewayRef?.paymentIntentId || "—"}</span>
                  </DetailRow>
                  <DetailRow label="Stripe session">
                    <span className="break-all font-mono text-xs">{detail.gatewayRef?.sessionId || "—"}</span>
                  </DetailRow>
                  <DetailRow label="Mode">{detail.gatewayRef?.livemode ? "Live" : "Test"}</DetailRow>
                  <DetailRow label="Verified via">
                    <span className="font-mono text-xs">{detail.gatewayRef?.verifiedVia || "—"}</span>
                  </DetailRow>
                </dl>
              </div>
            </div>

            <p className="rounded-xl border border-ink/10 bg-paper px-4 py-3 text-xs leading-relaxed text-ink-muted">
              These are the sanitized references stored with the payment. Stripe secret keys, webhook secrets and full
              card numbers are never persisted or returned by the API.
            </p>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
