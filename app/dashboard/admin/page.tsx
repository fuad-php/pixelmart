"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Boxes,
  Clock,
  DollarSign,
  Landmark,
  Package,
  ReceiptText,
  ShoppingBag,
  Store,
  Users,
} from "lucide-react";
import type { AdminOverview } from "@/lib/types";
import { api } from "@/lib/api";
import { formatDate, formatNumber, formatUsd } from "@/lib/format";
import { getErrorMessage } from "@/lib/utils";
import { DashboardHeading } from "@/components/dashboard/page-heading";
import { StatCard } from "@/components/dashboard/stat-card";
import { DashboardError, Panel, Thumb } from "@/components/dashboard/feedback";
import { CategoryDonutChart, RegistrationsChart, RevenueOrdersChart } from "@/components/charts/admin-charts";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton, StatCardsSkeleton } from "@/components/ui/skeleton";

function OverviewSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading admin overview">
      <div className="space-y-2">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-4 w-[30rem] max-w-full" />
      </div>
      <StatCardsSkeleton count={8} />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="card-base space-y-4 p-5">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-[300px] w-full rounded-xl" />
        </div>
        <div className="card-base space-y-4 p-5">
          <Skeleton className="h-5 w-44" />
          <Skeleton className="h-[260px] w-full rounded-xl" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <div className="card-base space-y-4 p-5">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-[300px] w-full rounded-xl" />
        </div>
        <div className="card-base space-y-4 p-5">
          <Skeleton className="h-5 w-48" />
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

export default function AdminOverviewPage() {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data: payload } = await api.get<AdminOverview>("/api/admin/overview");
      setData(payload);
    } catch (err) {
      setError(getErrorMessage(err, "We could not load the admin overview."));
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
          title="Admin overview"
          description="Marketplace health at a glance — accounts, catalog review, verified revenue and platform commission."
        />
        <DashboardError
          title="We couldn't load the admin overview"
          message={error || "Something went wrong while loading marketplace metrics."}
          onRetry={() => setReloadKey((value) => value + 1)}
          retrying={loading}
        />
      </div>
    );
  }

  const { stats, monthlySales, monthlyRegistrations, categoryDistribution, pendingProducts } = data;

  return (
    <div className="space-y-6">
      <DashboardHeading
        title="Admin overview"
        description="Marketplace health at a glance — accounts, catalog review, verified revenue and platform commission. Revenue figures only count payments verified through Stripe."
        actions={
          <>
            <Link href="/dashboard/admin/users" className={buttonVariants({ variant: "secondary", size: "md" })}>
              <Users className="h-4 w-4" aria-hidden="true" />
              Manage users
            </Link>
            <Link href="/dashboard/admin/products" className={buttonVariants({ variant: "primary", size: "md" })}>
              <Boxes className="h-4 w-4" aria-hidden="true" />
              Review products
              {stats.pendingApprovals > 0 ? (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full border border-ink bg-lime px-1.5 font-mono text-[10px] font-bold text-ink">
                  {stats.pendingApprovals}
                </span>
              ) : null}
            </Link>
          </>
        }
      />

      {/* Headline stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total users"
          value={formatNumber(stats.totalUsers)}
          hint={`${formatNumber(stats.buyers)} buyers · ${formatNumber(stats.sellers)} sellers · ${formatNumber(stats.admins)} admin${stats.admins === 1 ? "" : "s"}${stats.blocked > 0 ? ` · ${formatNumber(stats.blocked)} blocked` : ""}`}
          icon={Users}
          tone="ink"
        />
        <StatCard
          label="Verified revenue"
          value={formatUsd(stats.verifiedRevenue)}
          hint={`${formatNumber(stats.paidOrders)} paid of ${formatNumber(stats.totalOrders)} order${stats.totalOrders === 1 ? "" : "s"}`}
          icon={DollarSign}
          tone="primary"
        />
        <StatCard
          label="Platform commission"
          value={formatUsd(stats.platformCommission)}
          hint={`Sellers net ${formatUsd(stats.sellerNet)} after fees`}
          icon={Landmark}
          tone="lime"
        />
        <StatCard
          label="Pending approvals"
          value={formatNumber(stats.pendingApprovals)}
          hint={`${formatNumber(stats.approvedProducts)} of ${formatNumber(stats.totalProducts)} product${stats.totalProducts === 1 ? "" : "s"} live`}
          icon={Clock}
          tone={stats.pendingApprovals > 0 ? "butter" : "mint"}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Sellers"
          value={formatNumber(stats.sellers)}
          hint="Accounts with the seller role"
          icon={Store}
          tone="sky"
        />
        <StatCard
          label="Buyers"
          value={formatNumber(stats.buyers)}
          hint="Accounts with the buyer role"
          icon={ShoppingBag}
          tone="lilac"
        />
        <StatCard
          label="Products"
          value={formatNumber(stats.totalProducts)}
          hint={`${formatNumber(stats.approvedProducts)} approved and live`}
          icon={Package}
          tone="blush"
        />
        <StatCard
          label="Paid orders"
          value={formatNumber(stats.paidOrders)}
          hint={`Out of ${formatNumber(stats.totalOrders)} total order${stats.totalOrders === 1 ? "" : "s"}`}
          icon={ReceiptText}
          tone="mint"
        />
      </div>

      {/* Revenue + registrations */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <RevenueOrdersChart data={monthlySales} />
        </div>
        <div className="min-w-0">
          <RegistrationsChart data={monthlyRegistrations} />
        </div>
      </div>

      {/* Categories + pending approvals */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <div className="min-w-0">
          <CategoryDonutChart data={categoryDistribution} />
        </div>

        <Panel
          title="Awaiting product review"
          description="Newest submissions from sellers. Approve them to publish, or reject with notes."
          action={
            <Link
              href="/dashboard/admin/products?status=pending"
              className="inline-flex items-center gap-1 text-sm font-semibold text-primary underline-offset-4 hover:underline"
            >
              Review queue
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          }
          bodyClassName="p-0"
        >
          {pendingProducts.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-12 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-success/25 bg-success/10 text-success">
                <Package className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="mt-3 font-display text-lg font-bold tracking-tight text-ink">The review queue is empty</p>
              <p className="mt-1 max-w-sm text-sm leading-relaxed text-ink-muted">
                Every submitted product has been reviewed. New listings will show up here as soon as sellers submit them.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {pendingProducts.slice(0, 6).map((product) => (
                <li key={product.id} className="flex items-center gap-3 px-5 py-3.5">
                  <Thumb src={product.thumbnail} alt={product.name} className="h-12 w-14" />
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/dashboard/admin/products?status=pending`}
                      className="block truncate font-display text-[15px] font-bold leading-snug tracking-tight text-ink transition-colors hover:text-primary"
                    >
                      {product.name}
                    </Link>
                    <p className="mt-0.5 truncate font-mono text-[11px] text-ink-muted">
                      {product.sellerName || "Unknown seller"} · {product.categoryName}
                    </p>
                  </div>
                  <div className="hidden shrink-0 text-right sm:block">
                    <p className="font-mono text-sm font-semibold text-ink">{formatUsd(product.effectivePrice)}</p>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                      {formatDate(product.createdAt)}
                    </p>
                  </div>
                  <Link
                    href="/dashboard/admin/products?status=pending"
                    className={buttonVariants({ variant: "secondary", size: "sm" })}
                  >
                    Review
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {pendingProducts.length > 6 ? (
            <div className="flex items-center justify-between gap-3 border-t border-line bg-paper/60 px-5 py-3">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                Showing 6 of {pendingProducts.length} pending
              </span>
              <Link
                href="/dashboard/admin/products?status=pending"
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary underline-offset-4 hover:underline"
              >
                See all pending
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          ) : null}
        </Panel>
      </div>
    </div>
  );
}
