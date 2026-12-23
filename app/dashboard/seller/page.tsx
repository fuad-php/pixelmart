"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Boxes,
  Clock,
  Package,
  PlusCircle,
  ReceiptText,
  Star,
  Store,
  TrendingUp,
  Wallet,
} from "lucide-react";
import type { SellerOverview } from "@/lib/types";
import { api } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { formatNumber, formatUsd } from "@/lib/format";
import { DashboardHeading } from "@/components/dashboard/page-heading";
import { StatCard } from "@/components/dashboard/stat-card";
import { DashboardError, Panel, Thumb } from "@/components/dashboard/feedback";
import { SellerMonthlyChart } from "@/components/charts/seller-charts";
import { EmptyState } from "@/components/shared/empty-state";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton, StatCardsSkeleton } from "@/components/ui/skeleton";

const STATUS_TILES: {
  key: keyof SellerOverview["products"];
  label: string;
  tone: string;
  dot: string;
}[] = [
  { key: "total", label: "Total products", tone: "bg-surface", dot: "bg-ink" },
  { key: "approved", label: "Approved & live", tone: "bg-success/10 border-success/25", dot: "bg-success" },
  { key: "pending", label: "Pending review", tone: "bg-warning/10 border-warning/25", dot: "bg-warning" },
  { key: "rejected", label: "Needs changes", tone: "bg-danger/10 border-danger/25", dot: "bg-danger" },
  { key: "archived", label: "Archived", tone: "bg-paper", dot: "bg-ink-muted" },
];

function OverviewSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading seller overview">
      <div className="space-y-2">
        <Skeleton className="h-9 w-72 max-w-full" />
        <Skeleton className="h-4 w-[28rem] max-w-full" />
      </div>
      <StatCardsSkeleton count={4} />
      <div className="card-base grid grid-cols-2 gap-3 p-5 sm:grid-cols-5">
        {[0, 1, 2, 3, 4].map((index) => (
          <Skeleton key={index} className="h-20 w-full rounded-xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="card-base space-y-4 p-5">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-[300px] w-full rounded-xl" />
        </div>
        <div className="card-base space-y-4 p-5">
          <Skeleton className="h-5 w-40" />
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="flex items-center gap-3">
              <Skeleton className="h-12 w-14 rounded-[10px]" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function SellerOverviewPage() {
  const { data: session } = useSession();
  const user = session?.user as { id?: string; name?: string | null } | undefined;
  const firstName = (user?.name || "").trim().split(/\s+/)[0] || "there";

  const [data, setData] = useState<SellerOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data: payload } = await api.get<SellerOverview>("/api/seller/overview");
      setData(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : "");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  if (loading && !data) return <OverviewSkeleton />;

  if (error || !data) {
    return (
      <div className="space-y-6">
        <DashboardHeading
          title={`Welcome back, ${firstName}`}
          description="Your storefront performance, catalog health and earnings at a glance."
        />
        <DashboardError
          title="We couldn't load your seller overview"
          message={error || "Something went wrong while loading your store metrics."}
          onRetry={() => setReloadKey((value) => value + 1)}
          retrying={loading}
        />
      </div>
    );
  }

  const { products, sales, rating, monthly, bestSellers } = data;
  const commissionPct = Math.round((sales.commissionRate || 0.1) * 100);
  const needsAttention = products.rejected > 0 || products.pending > 0;

  return (
    <div className="space-y-6">
      <DashboardHeading
        title={`Welcome back, ${firstName}`}
        description="Your storefront performance, catalog health and earnings at a glance. New products go live after an admin reviews them."
        actions={
          <>
            {user?.id ? (
              <Link href={`/creators/${user.id}`} className={buttonVariants({ variant: "secondary", size: "md" })}>
                <Store className="h-4 w-4" aria-hidden="true" />
                View storefront
              </Link>
            ) : null}
            <Link href="/dashboard/seller/products/add" className={buttonVariants({ variant: "primary", size: "md" })}>
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              Add product
            </Link>
          </>
        }
      />

      {/* Headline stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Gross sales"
          value={formatUsd(sales.gross)}
          hint={`${formatNumber(sales.orders)} paid order${sales.orders === 1 ? "" : "s"} containing your products`}
          icon={TrendingUp}
          tone="primary"
        />
        <StatCard
          label="Net earnings"
          value={formatUsd(sales.net)}
          hint={`After the ${commissionPct}% platform fee (${formatUsd(sales.commission)} commission)`}
          icon={Wallet}
          tone="lime"
        />
        <StatCard
          label="Units sold"
          value={formatNumber(sales.units)}
          hint={`${formatNumber(sales.totalSales)} lifetime product sales`}
          icon={ReceiptText}
          tone="sky"
        />
        <StatCard
          label="Average rating"
          value={rating.count > 0 ? `${rating.average.toFixed(1)} / 5` : "No ratings yet"}
          hint={
            rating.count > 0
              ? `Across ${formatNumber(rating.count)} verified-buyer review${rating.count === 1 ? "" : "s"}`
              : "Ratings appear once buyers review your products"
          }
          icon={Star}
          tone="butter"
        />
      </div>

      {/* Catalog health */}
      <Panel
        title="Catalog health"
        description="Every product you've submitted, grouped by review status."
        action={
          <Link
            href="/dashboard/seller/products"
            className="inline-flex items-center gap-1 text-sm font-semibold text-primary underline-offset-4 hover:underline"
          >
            Manage products
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        }
        bodyClassName="p-4 sm:p-5"
      >
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {STATUS_TILES.map((tile) => (
            <div key={tile.key} className={`rounded-xl border border-line px-4 py-3.5 ${tile.tone}`}>
              <dt className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                <span className={`h-1.5 w-1.5 rounded-[1px] ${tile.dot}`} aria-hidden="true" />
                {tile.label}
              </dt>
              <dd className="mt-1.5 font-display text-2xl font-bold leading-none tracking-tight text-ink">
                {formatNumber(products[tile.key])}
              </dd>
            </div>
          ))}
        </dl>

        {needsAttention ? (
          <div className="mt-4 flex flex-col gap-3 rounded-xl border border-ink/10 bg-paper px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-start gap-2.5 text-sm leading-relaxed text-ink-muted">
              {products.rejected > 0 ? (
                <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
              ) : (
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
              )}
              <span>
                {products.rejected > 0
                  ? `${products.rejected} product${products.rejected === 1 ? " needs" : "s need"} changes before they can go live. Open My products to read the reviewer's notes and resubmit.`
                  : `${products.pending} product${products.pending === 1 ? " is" : "s are"} waiting for admin review. You'll be able to publish updates once approved.`}
              </span>
            </p>
            <Link href="/dashboard/seller/products" className={buttonVariants({ variant: "secondary", size: "sm" })}>
              Open My products
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        ) : products.total === 0 ? (
          <div className="mt-4 flex flex-col gap-3 rounded-xl border border-dashed border-ink/20 bg-paper px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-start gap-2.5 text-sm leading-relaxed text-ink-muted">
              <Package className="mt-0.5 h-4 w-4 shrink-0 text-ink" aria-hidden="true" />
              <span>Your storefront is empty. Publish your first digital product — it takes about five minutes.</span>
            </p>
            <Link href="/dashboard/seller/products/add" className={buttonVariants({ variant: "primary", size: "sm" })}>
              <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Add your first product
            </Link>
          </div>
        ) : null}
      </Panel>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        {/* Monthly chart */}
        <div className="min-w-0">
          <SellerMonthlyChart data={monthly} rate={sales.commissionRate} />
        </div>

        {/* Best sellers */}
        <Panel
          title="Best sellers"
          description="Your top products by units sold."
          action={
            <Link
              href="/dashboard/seller/sales"
              className="inline-flex items-center gap-1 text-sm font-semibold text-primary underline-offset-4 hover:underline"
            >
              All sales
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          }
          bodyClassName="p-0"
        >
          {bestSellers.length === 0 ? (
            <EmptyState
              icon={Boxes}
              title="No sales yet"
              description="When a buyer purchases one of your products, it will show up here with units sold and net earnings."
              tone="paper"
              className="rounded-none border-0"
              action={
                <Link href="/explore" className={buttonVariants({ variant: "secondary", size: "sm" })}>
                  See the marketplace
                </Link>
              }
            />
          ) : (
            <ol className="divide-y divide-line">
              {bestSellers.map((item, index) => (
                <li key={item.productId} className="flex items-center gap-3 px-5 py-3.5">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-ink/15 bg-paper font-mono text-[11px] font-bold text-ink">
                    {index + 1}
                  </span>
                  <Thumb src={item.thumbnail} alt={item.name} className="h-12 w-14" />
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/products/${item.slug}`}
                      className="block truncate font-display text-[15px] font-bold leading-snug tracking-tight text-ink transition-colors hover:text-primary"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-0.5 font-mono text-[11px] text-ink-muted">
                      {formatNumber(item.units)} sold · {formatUsd(item.gross)} gross
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-mono text-sm font-semibold text-ink">{formatUsd(item.net)}</p>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">net</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
          <div className="flex items-center justify-between gap-3 border-t border-line bg-paper/60 px-5 py-3">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
              Commission {commissionPct}% · you keep {100 - commissionPct}%
            </span>
            <Link
              href="/dashboard/seller/earnings"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary underline-offset-4 hover:underline"
            >
              Earnings
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </Panel>
      </div>
    </div>
  );
}
