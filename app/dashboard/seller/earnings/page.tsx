"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Banknote, Landmark, Package, ReceiptText, TrendingUp, Wallet } from "lucide-react";
import type { EarningRow } from "@/lib/types";
import { api } from "@/lib/api";
import { formatDateTime, formatNumber, formatUsd } from "@/lib/format";
import { getErrorMessage } from "@/lib/utils";
import { DashboardHeading } from "@/components/dashboard/page-heading";
import { StatCard } from "@/components/dashboard/stat-card";
import { DashboardError, Panel } from "@/components/dashboard/feedback";
import { buttonVariants } from "@/components/ui/button";
import { StatCardsSkeleton, TableSkeleton } from "@/components/ui/skeleton";
import { TableCard, TBody, Td, Th, THead, Tr } from "@/components/dashboard/table";

interface EarningsPayload {
  totals: {
    gross: number;
    commission: number;
    net: number;
    units: number;
    orders: number;
    commissionRate: number;
  };
  history: EarningRow[];
}

export default function SellerEarningsPage() {
  const [data, setData] = useState<EarningsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data: payload } = await api.get<EarningsPayload>("/api/seller/earnings");
      setData(payload);
    } catch (err) {
      setError(getErrorMessage(err, "We could not load your earnings."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  if (loading && !data) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading earnings">
        <div className="space-y-2">
          <div className="h-9 w-56 animate-pulse rounded-lg bg-line/60" />
          <div className="h-4 w-[30rem] max-w-full animate-pulse rounded-lg bg-line/50" />
        </div>
        <StatCardsSkeleton count={4} />
        <TableSkeleton rows={6} />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="space-y-6">
        <DashboardHeading
          title="Earnings"
          description="Your payout summary after the PixelMart platform fee, plus the most recent paid orders."
        />
        <DashboardError
          title="We couldn't load your earnings"
          message={error || "Something went wrong while loading your earnings."}
          onRetry={() => setReloadKey((value) => value + 1)}
          retrying={loading}
        />
      </div>
    );
  }

  const { totals, history } = data;
  const commissionPct = Math.round((totals.commissionRate || 0.1) * 100);
  const keepPct = 100 - commissionPct;

  return (
    <div className="space-y-6">
      <DashboardHeading
        title="Earnings"
        description="Your payout summary after the PixelMart platform fee, plus the most recent paid orders that contributed to it."
        actions={
          <Link href="/dashboard/seller/sales" className={buttonVariants({ variant: "secondary", size: "md" })}>
            <ReceiptText className="h-4 w-4" aria-hidden="true" />
            All sales
          </Link>
        }
      />

      {/* Payout hero */}
      <div className="relative overflow-hidden rounded-2xl border border-ink bg-ink p-6 text-paper shadow-hard sm:p-7">
        <div className="pixel-grid-dark pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-lime">
              Net earnings · all time
            </p>
            <p className="mt-2 font-display text-[40px] font-bold leading-none tracking-tight sm:text-[52px]">
              {formatUsd(totals.net)}
            </p>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-paper/65">
              From {formatUsd(totals.gross)} in gross sales across {formatNumber(totals.orders)} paid order
              {totals.orders === 1 ? "" : "s"} and {formatNumber(totals.units)} unit{totals.units === 1 ? "" : "s"}. The
              platform fee of {commissionPct}% ({formatUsd(totals.commission)}) is already deducted.
            </p>
          </div>
          <dl className="grid shrink-0 grid-cols-2 gap-3 sm:grid-cols-3 lg:w-[360px]">
            <div className="rounded-xl border border-paper/15 bg-paper/[0.06] px-3.5 py-3">
              <dt className="font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-paper/55">You keep</dt>
              <dd className="mt-1 font-display text-xl font-bold leading-none text-lime">{keepPct}%</dd>
            </div>
            <div className="rounded-xl border border-paper/15 bg-paper/[0.06] px-3.5 py-3">
              <dt className="font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-paper/55">Fee</dt>
              <dd className="mt-1 font-display text-xl font-bold leading-none">{commissionPct}%</dd>
            </div>
            <div className="col-span-2 rounded-xl border border-paper/15 bg-paper/[0.06] px-3.5 py-3 sm:col-span-1">
              <dt className="font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-paper/55">Orders</dt>
              <dd className="mt-1 font-display text-xl font-bold leading-none">{formatNumber(totals.orders)}</dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Gross sales"
          value={formatUsd(totals.gross)}
          hint="Buyer payments for your products before fees"
          icon={TrendingUp}
          tone="primary"
        />
        <StatCard
          label="Platform commission"
          value={formatUsd(totals.commission)}
          hint={`${commissionPct}% platform fee (rate ${(totals.commissionRate || 0.1).toFixed(2)})`}
          icon={Landmark}
          tone="butter"
        />
        <StatCard
          label="Net earnings"
          value={formatUsd(totals.net)}
          hint={`${keepPct}% of gross sales paid to you`}
          icon={Wallet}
          tone="lime"
        />
        <StatCard
          label="Units sold"
          value={formatNumber(totals.units)}
          hint={`${formatNumber(totals.orders)} paid order${totals.orders === 1 ? "" : "s"}`}
          icon={Package}
          tone="sky"
        />
      </div>

      <Panel
        title="Earnings history"
        description="One row per paid order, newest first. Shows up to the 100 most recent orders."
        bodyClassName="p-0"
      >
        {history.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <div className="mx-auto flex max-w-sm flex-col items-center gap-2">
              <Banknote className="h-6 w-6 text-ink-muted" aria-hidden="true" />
              <p className="font-medium text-ink">No earnings yet</p>
              <p className="text-sm text-ink-muted">
                Your first payout will appear here once a buyer completes a paid order for one of your products.
              </p>
              <Link
                href="/dashboard/seller/products/add"
                className={buttonVariants({ variant: "secondary", size: "sm" })}
              >
                Add a product
              </Link>
            </div>
          </div>
        ) : (
          <TableCard className="rounded-none border-0 shadow-none">
            <THead>
              <Th>Order</Th>
              <Th>Paid</Th>
              <Th>Buyer</Th>
              <Th className="text-right">Items</Th>
              <Th className="text-right">Units</Th>
              <Th className="text-right">Gross</Th>
              <Th className="text-right">Commission</Th>
              <Th className="text-right">Net</Th>
            </THead>
            <TBody>
              {history.map((row) => (
                <Tr key={row.orderId}>
                  <Td>
                    <span className="font-mono text-xs font-semibold text-ink">{row.orderNumber}</span>
                  </Td>
                  <Td>
                    <span className="whitespace-nowrap font-mono text-xs text-ink-muted">
                      {formatDateTime(row.paidAt)}
                    </span>
                  </Td>
                  <Td>
                    <span className="text-sm text-ink">{row.buyerName || "PixelMart buyer"}</span>
                  </Td>
                  <Td className="text-right">
                    <span className="font-mono text-sm text-ink">{formatNumber(row.items)}</span>
                  </Td>
                  <Td className="text-right">
                    <span className="font-mono text-sm text-ink">{formatNumber(row.units)}</span>
                  </Td>
                  <Td className="text-right">
                    <span className="font-mono text-sm font-semibold text-ink">{formatUsd(row.gross)}</span>
                  </Td>
                  <Td className="text-right">
                    <span className="font-mono text-sm text-ink-muted">−{formatUsd(row.commission)}</span>
                  </Td>
                  <Td className="text-right">
                    <span className="font-mono text-sm font-semibold text-success">{formatUsd(row.net)}</span>
                  </Td>
                </Tr>
              ))}
            </TBody>
          </TableCard>
        )}
      </Panel>

      <p className="px-1 text-xs leading-relaxed text-ink-muted">
        Payouts are calculated from verified Stripe payments only. Failed, cancelled or pending orders never count
        toward your earnings. For a per-product breakdown, open{" "}
        <Link href="/dashboard/seller/sales" className="font-medium text-primary underline-offset-4 hover:underline">
          Sales
        </Link>
        .
      </p>
    </div>
  );
}
