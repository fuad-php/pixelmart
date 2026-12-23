"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Eye, ReceiptText } from "lucide-react";
import type { Meta, Order, OrderStatus } from "@/lib/types";
import { api, withQuery } from "@/lib/api";
import { formatDate, formatUsd } from "@/lib/format";
import { DashboardHeading } from "@/components/dashboard/page-heading";
import { DashboardError, Thumb } from "@/components/dashboard/feedback";
import { Pagination } from "@/components/shared/pagination";
import { StatusBadge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { TableSkeleton } from "@/components/ui/skeleton";
import { FilterBar, TableCard, TBody, Td, Th, THead, TableEmpty, Tr } from "@/components/dashboard/table";

const STATUS_OPTIONS: { value: "" | OrderStatus; label: string }[] = [
  { value: "", label: "All statuses" },
  { value: "paid", label: "Paid" },
  { value: "pending", label: "Pending" },
  { value: "failed", label: "Failed" },
  { value: "cancelled", label: "Cancelled" },
];

const PAGE_LIMIT = 10;

export default function BuyerPurchasesPage() {
  const [status, setStatus] = useState<"" | OrderStatus>("");
  const [page, setPage] = useState(1);
  const [orders, setOrders] = useState<Order[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data, meta: responseMeta } = await api.get<Order[]>(
        withQuery("/api/buyer/orders", { status: status || undefined, page, limit: PAGE_LIMIT }),
      );
      setOrders(Array.isArray(data) ? data : []);
      setMeta(responseMeta ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "");
    } finally {
      setLoading(false);
      setLoaded(true);
    }
  }, [status, page]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const changeStatus = (value: string) => {
    setStatus(value as "" | OrderStatus);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <DashboardHeading
        title="My purchases"
        description="Every order you've placed on PixelMart — receipts, payment status and download access."
        actions={
          <Link href="/explore" className={buttonVariants({ variant: "secondary", size: "md" })}>
            Explore products
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        }
      />

      <FilterBar>
        <div className="w-full sm:w-48">
          <Select value={status} onChange={(event) => changeStatus(event.target.value)} aria-label="Filter by order status">
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value || "all"} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>
        <p className="text-sm text-ink-muted sm:ml-auto" aria-live="polite">
          {meta ? (
            <>
              <span className="font-mono font-semibold text-ink">{meta.total}</span> order{meta.total === 1 ? "" : "s"}
              {status ? ` · ${STATUS_OPTIONS.find((option) => option.value === status)?.label.toLowerCase()}` : ""}
            </>
          ) : (
            "Loading orders…"
          )}
        </p>
      </FilterBar>

      {error && orders.length === 0 && !loading ? (
        <DashboardError
          message={error}
          onRetry={() => setReloadKey((value) => value + 1)}
          retrying={loading}
        />
      ) : !loaded ? (
        <TableSkeleton rows={5} />
      ) : (
        <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
          <TableCard
            footer={meta && meta.totalPages > 1 ? <Pagination meta={meta} onPageChange={setPage} className="pt-0" /> : undefined}
          >
            <THead>
              <Th>Order</Th>
              <Th>Items</Th>
              <Th>Total</Th>
              <Th>Status</Th>
              <Th>Placed</Th>
              <Th className="text-right">Action</Th>
            </THead>
            <TBody>
              {orders.length === 0 ? (
                <TableEmpty colSpan={6}>
                  <div className="mx-auto flex max-w-sm flex-col items-center gap-2">
                    <ReceiptText className="h-6 w-6 text-ink-muted" aria-hidden="true" />
                    <p className="font-medium text-ink">No orders here yet</p>
                    <p className="text-sm text-ink-muted">
                      {status
                        ? "No orders match this status. Try a different filter."
                        : "When you complete a purchase, the order and its receipt will appear here."}
                    </p>
                    {!status ? (
                      <Link href="/explore" className={buttonVariants({ variant: "primary", size: "sm" })}>
                        Browse the marketplace
                      </Link>
                    ) : null}
                  </div>
                </TableEmpty>
              ) : (
                orders.map((order) => (
                  <Tr key={order.id}>
                    <Td>
                      <Link
                        href={`/dashboard/buyer/purchases/${order.id}`}
                        className="font-mono text-xs font-bold text-ink underline-offset-4 hover:text-primary hover:underline"
                      >
                        {order.orderNumber}
                      </Link>
                      {order.coupon ? (
                        <p className="mt-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-success">
                          Coupon {order.coupon.code}
                        </p>
                      ) : null}
                    </Td>
                    <Td>
                      <div className="flex items-center gap-2.5">
                        <div className="flex -space-x-2" aria-hidden="true">
                          {order.items.slice(0, 3).map((item) => (
                            <Thumb
                              key={item.productId}
                              src={item.thumbnail}
                              alt={item.name}
                              className="h-9 w-11 rounded-lg ring-2 ring-surface"
                            />
                          ))}
                        </div>
                        <div className="min-w-0">
                          <p className="max-w-[220px] truncate text-sm font-medium text-ink">
                            {order.items[0]?.name || "Order items"}
                          </p>
                          <p className="text-xs text-ink-muted">
                            {order.items.length} {order.items.length === 1 ? "item" : "items"}
                          </p>
                        </div>
                      </div>
                    </Td>
                    <Td>
                      <span className="font-mono text-sm font-semibold text-ink">{formatUsd(order.total)}</span>
                      {order.discount > 0 ? (
                        <p className="mt-0.5 font-mono text-[10px] text-success">−{formatUsd(order.discount)}</p>
                      ) : null}
                    </Td>
                    <Td>
                      <StatusBadge status={order.status} />
                    </Td>
                    <Td>
                      <span className="font-mono text-xs text-ink-muted">{formatDate(order.paidAt || order.createdAt)}</span>
                    </Td>
                    <Td className="text-right">
                      <Link
                        href={`/dashboard/buyer/purchases/${order.id}`}
                        className={buttonVariants({ variant: "secondary", size: "sm" })}
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        View
                      </Link>
                    </Td>
                  </Tr>
                ))
              )}
            </TBody>
          </TableCard>
        </div>
      )}
    </div>
  );
}
