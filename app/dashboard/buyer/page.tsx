"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Clock,
  Download,
  History,
  Package,
  ReceiptText,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Star,
  Wallet,
} from "lucide-react";
import type { BuyerOverview } from "@/lib/types";
import { api } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { formatBytes, formatDateTime, formatNumber, formatUsd, timeAgo } from "@/lib/format";
import { DashboardHeading } from "@/components/dashboard/page-heading";
import { StatCard } from "@/components/dashboard/stat-card";
import { DashboardError, Panel, Thumb } from "@/components/dashboard/feedback";
import { EmptyState } from "@/components/shared/empty-state";
import { DownloadButton } from "@/components/products/download-button";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton, StatCardsSkeleton } from "@/components/ui/skeleton";

function OverviewSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading buyer overview">
      <div className="space-y-2">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <StatCardsSkeleton count={4} />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="card-base space-y-4 p-5">
          <Skeleton className="h-5 w-40" />
          {[0, 1, 2].map((index) => (
            <div key={index} className="flex items-center gap-4">
              <Skeleton className="h-14 w-16 rounded-[10px]" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/3" />
              </div>
              <Skeleton className="h-9 w-28 rounded-[10px]" />
            </div>
          ))}
        </div>
        <div className="card-base space-y-4 p-5">
          <Skeleton className="h-5 w-36" />
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className="h-12 w-full" />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function BuyerOverviewPage() {
  const { data: session } = useSession();
  const userName = (session?.user as { name?: string | null } | undefined)?.name || "";
  const firstName = userName.trim().split(/\s+/)[0] || "there";

  const [data, setData] = useState<BuyerOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data: payload } = await api.get<BuyerOverview>("/api/buyer/overview");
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
        <DashboardHeading title={`Welcome back, ${firstName}`} description="Your purchases, downloads and saved products in one place." />
        <DashboardError
          message={error || "We could not load your buyer overview."}
          onRetry={() => setReloadKey((value) => value + 1)}
          retrying={loading}
        />
      </div>
    );
  }

  const { stats, recentPurchases, library, recentDownloads } = data;
  const updatedCount = library.filter((item) => item.hasUpdate).length;
  const freshLibrary = [...library].sort((a, b) => {
    if (a.hasUpdate !== b.hasUpdate) return a.hasUpdate ? -1 : 1;
    return new Date(b.purchasedAt).getTime() - new Date(a.purchasedAt).getTime();
  });

  return (
    <div className="space-y-6">
      <DashboardHeading
        title={`Welcome back, ${firstName}`}
        description="Your purchases, downloads and saved products in one place. Files unlock instantly after payment is verified."
        actions={
          <>
            <Link href="/explore" className={buttonVariants({ variant: "secondary", size: "md" })}>
              Explore products
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/dashboard/buyer/purchases" className={buttonVariants({ variant: "primary", size: "md" })}>
              <ReceiptText className="h-4 w-4" aria-hidden="true" />
              My purchases
            </Link>
          </>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total purchases"
          value={formatNumber(stats.totalPurchases)}
          hint="Paid orders placed with your account"
          icon={ShoppingBag}
          tone="primary"
        />
        <StatCard
          label="Total spent"
          value={formatUsd(stats.totalSpent)}
          hint="Lifetime verified spend across all orders"
          icon={Wallet}
          tone="lime"
        />
        <StatCard
          label="Library items"
          value={formatNumber(stats.downloadableProducts)}
          hint={updatedCount > 0 ? `${updatedCount} with new creator updates` : "Products ready to download"}
          icon={Download}
          tone="sky"
        />
        <StatCard
          label="Reviews written"
          value={formatNumber(stats.totalReviews)}
          hint="Verified-buyer reviews published"
          icon={Star}
          tone="butter"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        {/* Library */}
        <Panel
          title="Your library"
          description="Every product you own, with creator updates and secure downloads."
          action={
            updatedCount > 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-ink/20 bg-lime px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-ink">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {updatedCount} update{updatedCount === 1 ? "" : "s"}
              </span>
            ) : null
          }
          bodyClassName="p-0"
        >
          {freshLibrary.length === 0 ? (
            <EmptyState
              icon={Package}
              title="Your library is empty — for now"
              description="When you buy a digital product it lands here instantly, along with any updates its creator publishes."
              tone="paper"
              className="rounded-none border-0"
              action={
                <Link href="/explore" className={buttonVariants({ variant: "primary", size: "md" })}>
                  Find your first product
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              }
            />
          ) : (
            <ul className="divide-y divide-line">
              {freshLibrary.map((item) => {
                const newUpdates = item.updates.filter((update) => update.isNew);
                return (
                  <li key={item.productId} className="px-5 py-4">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                      <div className="flex min-w-0 flex-1 items-start gap-4">
                        <Thumb src={item.thumbnail} alt={item.name} className="h-16 w-20" />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            {item.available ? (
                              <Link
                                href={`/products/${item.slug}`}
                                className="font-display text-[16px] font-bold leading-snug tracking-tight text-ink transition-colors hover:text-primary"
                              >
                                {item.name}
                              </Link>
                            ) : (
                              <span className="font-display text-[16px] font-bold leading-snug tracking-tight text-ink-muted">
                                {item.name}
                              </span>
                            )}
                            {item.hasUpdate ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-ink/20 bg-lime px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-ink">
                                <Sparkles className="h-3 w-3" aria-hidden="true" />
                                Updated
                              </span>
                            ) : null}
                            {!item.available ? (
                              <span className="rounded-full border border-ink/15 bg-paper px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                                Unlisted
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-ink-muted">
                            <span>Order {item.orderNumber}</span>
                            <span aria-hidden="true">·</span>
                            <span>Bought {formatDateTime(item.purchasedAt)}</span>
                            {item.fileType ? (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>
                                  .{item.fileType.toUpperCase()} · {formatBytes(item.fileSize)}
                                </span>
                              </>
                            ) : null}
                          </p>
                          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
                            <span className="inline-flex items-center gap-1">
                              <Download className="h-3.5 w-3.5" aria-hidden="true" />
                              {item.downloadCount > 0 ? `${item.downloadCount} download${item.downloadCount === 1 ? "" : "s"}` : "Not downloaded yet"}
                            </span>
                            {item.lastAccessedAt ? (
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                                Last {timeAgo(item.lastAccessedAt)}
                              </span>
                            ) : null}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-stretch">
                        {item.available ? (
                          <DownloadButton productId={item.productId} label="Download" variant="lime" size="sm" />
                        ) : (
                          <span className="inline-flex h-9 items-center justify-center rounded-[10px] border border-ink/15 bg-paper px-3.5 text-sm font-medium text-ink-muted">
                            No longer listed
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Creator updates */}
                    {newUpdates.length > 0 ? (
                      <div className="mt-3 rounded-xl border border-ink/10 bg-paper px-4 py-3 sm:ml-24">
                        <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-primary">
                          <RefreshCw className="h-3 w-3" aria-hidden="true" />
                          New since your purchase
                        </p>
                        <ul className="mt-2 space-y-2.5">
                          {newUpdates.slice(0, 3).map((update) => (
                            <li key={update.id} className="text-sm">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="rounded-md border border-ink bg-ink px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-paper">
                                  v{update.version}
                                </span>
                                <span className="font-semibold text-ink">{update.title}</span>
                                <span className="font-mono text-[11px] text-ink-muted">{formatDateTime(update.createdAt)}</span>
                              </div>
                              {update.notes ? (
                                <p className="mt-1 whitespace-pre-line text-[13px] leading-relaxed text-ink-muted">{update.notes}</p>
                              ) : null}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        {/* Side column */}
        <div className="space-y-6">
          <Panel
            title="Recent purchases"
            description="Your last five paid orders."
            action={
              <Link
                href="/dashboard/buyer/purchases"
                className="inline-flex items-center gap-1 text-sm font-semibold text-primary underline-offset-4 hover:underline"
              >
                View all
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            }
            bodyClassName="p-0"
          >
            {recentPurchases.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-ink-muted">No paid orders yet.</p>
            ) : (
              <ul className="divide-y divide-line">
                {recentPurchases.map((order) => (
                  <li key={order.id}>
                    <Link
                      href={`/dashboard/buyer/purchases/${order.id}`}
                      className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-paper"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-mono text-xs font-bold text-ink">{order.orderNumber}</p>
                        <p className="mt-0.5 text-xs text-ink-muted">
                          {order.paidAt ? formatDateTime(order.paidAt) : formatDateTime(order.createdAt)} ·{" "}
                          {order.items.length} {order.items.length === 1 ? "item" : "items"}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2.5">
                        <span className="font-mono text-sm font-semibold text-ink">{formatUsd(order.total)}</span>
                        <ArrowUpRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel
            title="Recent downloads"
            description="Files you've grabbed recently."
            bodyClassName="p-0"
          >
            {recentDownloads.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <History className="mx-auto h-6 w-6 text-ink-muted" aria-hidden="true" />
                <p className="mt-2 text-sm text-ink-muted">
                  You haven&apos;t downloaded anything yet. Hit <span className="font-medium text-ink">Download</span> in your
                  library and it will show up here.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {recentDownloads.map((item) => (
                  <li key={item.productId} className="flex items-center gap-3 px-5 py-3">
                    <Thumb src={item.thumbnail} alt={item.name} className="h-10 w-12" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{item.name}</p>
                      <p className="mt-0.5 text-xs text-ink-muted">
                        {item.lastAccessedAt ? timeAgo(item.lastAccessedAt) : "—"} · {item.downloadCount} download{item.downloadCount === 1 ? "" : "s"}
                      </p>
                    </div>
                    {item.available ? <DownloadButton productId={item.productId} label="Get" variant="secondary" size="sm" /> : null}
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <div className="relative overflow-hidden rounded-2xl border border-ink bg-ink p-5 text-paper shadow-hard">
            <div className="pixel-grid-dark pointer-events-none absolute inset-0" aria-hidden="true" />
            <div className="relative">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-lime/40 bg-lime text-ink">
                <BadgeCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="mt-3 font-display text-lg font-bold leading-tight tracking-tight">Share your experience</p>
              <p className="mt-1.5 text-sm leading-relaxed text-paper/65">
                Verified buyers can review every product they own — it helps creators and future buyers alike.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href="/dashboard/buyer/reviews" className={buttonVariants({ variant: "lime", size: "sm" })}>
                  Write a review
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href="/dashboard/buyer/wishlist"
                  className="inline-flex h-9 items-center rounded-[10px] border border-paper/25 px-3.5 text-sm font-semibold text-paper transition-colors hover:border-lime hover:text-lime"
                >
                  Wishlist
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
