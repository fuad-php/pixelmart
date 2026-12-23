"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Package, ReceiptText, TrendingUp, Wallet } from "lucide-react";
import type { Meta, SaleRow } from "@/lib/types";
import { api, withQuery } from "@/lib/api";
import { formatDateTime, formatNumber, formatUsd } from "@/lib/format";
import { getErrorMessage } from "@/lib/utils";
import { DashboardHeading } from "@/components/dashboard/page-heading";
import { StatCard } from "@/components/dashboard/stat-card";
import { DashboardError, Thumb } from "@/components/dashboard/feedback";
import { Pagination } from "@/components/shared/pagination";
import { buttonVariants } from "@/components/ui/button";
import { StatCardsSkeleton, TableSkeleton } from "@/components/ui/skeleton";
import { TableCard, TBody, Td, Th, THead, TableEmpty, Tr } from "@/components/dashboard/table";

const PAGE_LIMIT = 10;

interface SalesPayload {
  items: SaleRow[];
  totals: { gross: number; commission: number; net: number; units: number };
}

export default function SellerSalesPage() {
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<SaleRow[]>([]);
  const [totals, setTotals] = useState<SalesPayload["totals"] | null>(null);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data, meta: responseMeta } = await api.get<SalesPayload>(
        withQuery("/api/seller/sales", { page, limit: PAGE_LIMIT }),
      );
      setItems(Array.isArray(data?.items) ? data.items : []);
      setTotals(data?.totals ?? null);
      setMeta(responseMeta ?? null);
    } catch (err) {
      setError(getErrorMessage(err, "We could not load your sales."));
    } finally {
      setLoading(false);
      setLoaded(true);
    }
  }, [page]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  if (!loaded && loading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading sales">
        <div className="space-y-2">
          <div className="h-9 w-56 animate-pulse rounded-lg bg-line/60" />
          <div className="h-4 w-[28rem] max-w-full animate-pulse rounded-lg bg-line/50" />
        </div>
        <StatCardsSkeleton count={4} />
        <TableSkeleton rows={5} />
      </div>
    );
  }

  if (error && items.length === 0 && !totals) {
    return (
      <div className="space-y-6">
        <DashboardHeading
          title="Sales"
          description="Every paid order that includes one of your products, with the platform fee and your net earnings."
        />
        <DashboardError
          title="We couldn't load your sales"
          message={error}
          onRetry={() => setReloadKey((value) => value + 1)}
          retrying={loading}
        />
      </div>
    );
  }

  const commissionPct = totals && totals.gross > 0 ? Math.round((totals.commission / totals.gross) * 100) : 10;

  return (
    <div className="space-y-6">
      <DashboardHeading
        title="Sales"
        description="Every paid order that includes one of your products, with the platform fee and your net earnings. Only verified payments are counted."
        actions={
          <Link href="/dashboard/seller/earnings" className={buttonVariants({ variant: "secondary", size: "md" })}>
            <Wallet className="h-4 w-4" aria-hidden="true" />
            View earnings
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Gross sales"
          value={formatUsd(totals?.gross ?? 0)}
          hint="Total paid by buyers for your products"
          icon={TrendingUp}
          tone="primary"
        />
        <StatCard
          label="Platform commission"
          value={formatUsd(totals?.commission ?? 0)}
          hint={`${commissionPct}% platform fee retained by PixelMart`}
          icon={ReceiptText}
          tone="butter"
        />
        <StatCard
          label="Net earnings"
          value={formatUsd(totals?.net ?? 0)}
          hint="What you keep after the platform fee"
          icon={Wallet}
          tone="lime"
        />
        <StatCard
          label="Units sold"
          value={formatNumber(totals?.units ?? 0)}
          hint={meta ? `Across ${formatNumber(meta.total)} sale line${meta.total === 1 ? "" : "s"}` : undefined}
          icon={Package}
          tone="sky"
        />
      </div>

      <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
        <TableCard
          footer={
            meta && meta.totalPages > 1 ? (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-ink-muted">
                  Page <span className="font-mono font-semibold text-ink">{meta.page}</span> of{" "}
                  <span className="font-mono font-semibold text-ink">{meta.totalPages}</span>
                </p>
                <Pagination meta={meta} onPageChange={setPage} className="pt-0" />
              </div>
            ) : undefined
          }
        >
          <THead>
            <Th>Order</Th>
            <Th>Product</Th>
            <Th>Buyer</Th>
            <Th>Paid</Th>
            <Th className="text-right">Qty</Th>
            <Th className="text-right">Gross</Th>
            <Th className="text-right">Commission</Th>
            <Th className="text-right">Net</Th>
          </THead>
          <TBody>
            {items.length === 0 ? (
              <TableEmpty colSpan={8}>
                <div className="mx-auto flex max-w-sm flex-col items-center gap-2">
                  <ReceiptText className="h-6 w-6 text-ink-muted" aria-hidden="true" />
                  <p className="font-medium text-ink">No sales yet</p>
                  <p className="text-sm text-ink-muted">
                    When a buyer purchases one of your approved products, the sale will appear here with its fee
                    breakdown.
                  </p>
                  <Link href="/dashboard/seller/products" className={buttonVariants({ variant: "secondary", size: "sm" })}>
                    Manage my products
                  </Link>
                </div>
              </TableEmpty>
            ) : (
              items.map((sale) => (
                <Tr key={`${sale.orderId}-${sale.productId}`}>
                  <Td>
                    <span className="font-mono text-xs font-semibold text-ink">{sale.orderNumber}</span>
                  </Td>
                  <Td>
                    <div className="flex items-center gap-3">
                      <Thumb src={sale.thumbnail} alt={sale.productName} />
                      <div className="min-w-0 max-w-[260px]">
                        {sale.productSlug ? (
                          <Link
                            href={`/products/${sale.productSlug}`}
                            className="line-clamp-2 font-display text-[15px] font-bold leading-snug tracking-tight text-ink transition-colors hover:text-primary"
                          >
                            {sale.productName}
                          </Link>
                        ) : (
                          <span className="line-clamp-2 font-display text-[15px] font-bold leading-snug tracking-tight text-ink">
                            {sale.productName}
                          </span>
                        )}
                      </div>
                    </div>
                  </Td>
                  <Td>
                    <span className="text-sm text-ink">{sale.buyerName || "PixelMart buyer"}</span>
                  </Td>
                  <Td>
                    <span className="whitespace-nowrap font-mono text-xs text-ink-muted">
                      {formatDateTime(sale.paidAt)}
                    </span>
                  </Td>
                  <Td className="text-right">
                    <span className="font-mono text-sm text-ink">{sale.quantity}</span>
                  </Td>
                  <Td className="text-right">
                    <span className="font-mono text-sm font-semibold text-ink">{formatUsd(sale.gross)}</span>
                  </Td>
                  <Td className="text-right">
                    <span className="font-mono text-sm text-ink-muted">−{formatUsd(sale.commission)}</span>
                  </Td>
                  <Td className="text-right">
                    <span className="font-mono text-sm font-semibold text-success">{formatUsd(sale.net)}</span>
                  </Td>
                </Tr>
              ))
            )}
          </TBody>
        </TableCard>
      </div>

      <p className="flex items-center gap-1.5 px-1 text-xs leading-relaxed text-ink-muted">
        <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Commission is calculated per line item at the platform rate and rounded to the nearest cent. Totals above cover
        all of your paid sales, not just the current page.
      </p>
    </div>
  );
}
