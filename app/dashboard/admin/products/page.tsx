"use client";

import { Suspense, useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Archive,
  Check,
  Eye,
  Package,
  Search,
  Star,
  Trash2,
  TriangleAlert,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import type { Meta, ProductStatus, SellerProduct } from "@/lib/types";
import { ApiError, api, withQuery } from "@/lib/api";
import { formatBytes, formatDate, formatDateTime, formatNumber, formatUsd } from "@/lib/format";
import { getErrorMessage } from "@/lib/utils";
import { DashboardHeading } from "@/components/dashboard/page-heading";
import { DashboardError, DetailRow, Thumb } from "@/components/dashboard/feedback";
import { FilterBar, TableCard, TBody, Td, Th, THead, TableEmpty, Tr } from "@/components/dashboard/table";
import { Pagination } from "@/components/shared/pagination";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FieldError, Input, Label, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { TableSkeleton } from "@/components/ui/skeleton";

const PAGE_LIMIT = 10;

const STATUS_VALUES: ProductStatus[] = ["pending", "approved", "rejected", "archived"];

const STATUS_OPTIONS: { value: "" | ProductStatus; label: string }[] = [
  { value: "", label: "All statuses" },
  { value: "pending", label: "Pending review" },
  { value: "approved", label: "Approved & live" },
  { value: "rejected", label: "Rejected" },
  { value: "archived", label: "Archived" },
];

function ProductsFallback() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading products">
      <div className="space-y-2">
        <div className="h-9 w-56 animate-pulse rounded-lg bg-line/60" />
        <div className="h-4 w-[30rem] max-w-full animate-pulse rounded-lg bg-line/50" />
      </div>
      <div className="card-base h-16 w-full animate-pulse" />
      <TableSkeleton rows={6} />
    </div>
  );
}

function AdminProductsContent() {
  const searchParams = useSearchParams();
  const statusParam = searchParams.get("status") || "";
  const initialStatus = (STATUS_VALUES as string[]).includes(statusParam) ? (statusParam as ProductStatus) : "";

  const [status, setStatus] = useState<"" | ProductStatus>(initialStatus);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<SellerProduct[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [detail, setDetail] = useState<SellerProduct | null>(null);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);

  const [rejectTarget, setRejectTarget] = useState<SellerProduct | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState("");
  const [rejectBusy, setRejectBusy] = useState(false);

  const [archiveTarget, setArchiveTarget] = useState<SellerProduct | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SellerProduct | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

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
      const { data, meta: responseMeta } = await api.get<SellerProduct[]>(
        withQuery("/api/admin/products", {
          status: status || undefined,
          search: search || undefined,
          page,
          limit: PAGE_LIMIT,
        }),
      );
      setItems(Array.isArray(data) ? data : []);
      setMeta(responseMeta ?? null);
    } catch (err) {
      setError(getErrorMessage(err, "We could not load products."));
    } finally {
      setLoading(false);
      setLoaded(true);
    }
  }, [status, search, page]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const hasFilters = Boolean(status || searchInput.trim());

  const clearFilters = () => {
    setStatus("");
    setSearchInput("");
    setSearch("");
    setPage(1);
  };

  const mergeProduct = (previous: SellerProduct, updated: SellerProduct): SellerProduct => ({
    ...previous,
    ...updated,
    sellerEmail: updated.sellerEmail || previous.sellerEmail,
  });

  /** Updates the row (and open detail modal), then refreshes if the product left the active filter. */
  const applyUpdate = (updated: SellerProduct) => {
    setItems((previous) => previous.map((item) => (item.id === updated.id ? mergeProduct(item, updated) : item)));
    setDetail((previous) => (previous && previous.id === updated.id ? mergeProduct(previous, updated) : previous));
    if (status && updated.status !== status) {
      if (items.length === 1 && page > 1) setPage((value) => value - 1);
      else setReloadKey((value) => value + 1);
    }
  };

  // ── Approve ────────────────────────────────────────────────────────────
  const approve = async (product: SellerProduct) => {
    setActionBusyId(product.id);
    try {
      const { data } = await api.patch<SellerProduct>(`/api/admin/products/${product.id}/status`, {
        action: "approve",
      });
      applyUpdate(data);
      toast.success("Product approved", { description: `${product.name} is now live on the marketplace.` });
    } catch (err) {
      toast.error("Could not approve product", {
        description: getErrorMessage(err, "The product could not be approved."),
      });
    } finally {
      setActionBusyId(null);
    }
  };

  // ── Reject ─────────────────────────────────────────────────────────────
  const openReject = (product: SellerProduct) => {
    setRejectTarget(product);
    setRejectReason("");
    setRejectError("");
  };

  const submitReject = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!rejectTarget) return;
    const reason = rejectReason.trim();
    if (reason.length < 3) {
      setRejectError("Give the seller a reason (at least 3 characters).");
      return;
    }
    if (reason.length > 500) {
      setRejectError("Reason must be 500 characters or fewer.");
      return;
    }
    setRejectBusy(true);
    try {
      const { data } = await api.patch<SellerProduct>(`/api/admin/products/${rejectTarget.id}/status`, {
        action: "reject",
        reason,
      });
      applyUpdate(data);
      toast.success("Product rejected", {
        description: `${rejectTarget.name} was sent back to the seller with your notes.`,
      });
      setRejectTarget(null);
    } catch (err) {
      setRejectError(getErrorMessage(err, "The product could not be rejected."));
    } finally {
      setRejectBusy(false);
    }
  };

  // ── Archive ────────────────────────────────────────────────────────────
  const confirmArchive = async () => {
    if (!archiveTarget) return;
    setConfirmBusy(true);
    setActionBusyId(archiveTarget.id);
    try {
      const { data } = await api.patch<SellerProduct>(`/api/admin/products/${archiveTarget.id}/status`, {
        action: "archive",
      });
      applyUpdate(data);
      toast.success("Product archived", {
        description: `${archiveTarget.name} is hidden from the marketplace. Existing buyers keep their downloads.`,
      });
      setArchiveTarget(null);
    } catch (err) {
      toast.error("Could not archive product", {
        description: getErrorMessage(err, "The product could not be archived."),
      });
      setArchiveTarget(null);
    } finally {
      setConfirmBusy(false);
      setActionBusyId(null);
    }
  };

  // ── Delete ─────────────────────────────────────────────────────────────
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    // Products with paid sales can only be archived, so route the admin there instead.
    if (target.totalSales > 0) {
      setDeleteTarget(null);
      setArchiveTarget(target);
      return;
    }
    setConfirmBusy(true);
    setActionBusyId(target.id);
    try {
      await api.delete<{ id: string; deleted: boolean }>(`/api/admin/products/${target.id}`);
      toast.success("Product deleted", { description: `${target.name} was permanently removed.` });
      setDeleteTarget(null);
      setDetail((previous) => (previous && previous.id === target.id ? null : previous));
      if (items.length === 1 && page > 1) setPage((value) => value - 1);
      else setReloadKey((value) => value + 1);
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "";
      toast.error(code === "PRODUCT_HAS_SALES" ? "This product has paid orders" : "Could not delete product", {
        description: getErrorMessage(err, "The product could not be deleted."),
      });
      setDeleteTarget(null);
    } finally {
      setConfirmBusy(false);
      setActionBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <DashboardHeading
        title="Products"
        description="Moderate every listing on PixelMart. Approve new submissions to publish them, reject with clear notes, archive listings that break the rules, or delete products that were never sold."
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
            placeholder="Search product, seller or category…"
            aria-label="Search products"
            className="pl-10"
          />
        </div>
        <div className="w-full sm:w-48">
          <Select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as "" | ProductStatus);
              setPage(1);
            }}
            aria-label="Filter products by status"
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
              <span className="font-mono font-semibold text-ink">{meta.total}</span> product{meta.total === 1 ? "" : "s"}
              {status ? ` · ${STATUS_OPTIONS.find((option) => option.value === status)?.label.toLowerCase()}` : ""}
              {search ? ` · matching “${search}”` : ""}
            </>
          ) : (
            "Loading products…"
          )}
        </p>
      </FilterBar>

      {error && items.length === 0 && !loading ? (
        <DashboardError
          title="We couldn't load products"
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
              <Th>Product</Th>
              <Th>Seller</Th>
              <Th>Price</Th>
              <Th>Sales</Th>
              <Th>Status</Th>
              <Th>Submitted</Th>
              <Th className="text-right">Actions</Th>
            </THead>
            <TBody>
              {items.length === 0 ? (
                <TableEmpty colSpan={7}>
                  <div className="mx-auto flex max-w-sm flex-col items-center gap-2">
                    <Package className="h-6 w-6 text-ink-muted" aria-hidden="true" />
                    <p className="font-medium text-ink">
                      {hasFilters ? "No products match these filters" : "No products on the marketplace yet"}
                    </p>
                    <p className="text-sm text-ink-muted">
                      {hasFilters
                        ? "Try a different status or search term."
                        : "When sellers submit listings, they'll appear here for review."}
                    </p>
                    {hasFilters ? (
                      <Button variant="secondary" size="sm" className="mt-1" onClick={clearFilters}>
                        Clear filters
                      </Button>
                    ) : null}
                  </div>
                </TableEmpty>
              ) : (
                items.map((product) => {
                  const busy = actionBusyId === product.id;
                  const isPending = product.status === "pending";
                  return (
                    <Tr key={product.id}>
                      <Td>
                        <div className="flex items-start gap-3">
                          <Thumb src={product.thumbnail?.url} alt={product.name} className="h-14 w-16" />
                          <div className="min-w-0 max-w-[280px]">
                            <button
                              type="button"
                              onClick={() => setDetail(product)}
                              className="text-left font-display text-[15px] font-bold leading-snug tracking-tight text-ink transition-colors hover:text-primary"
                            >
                              {product.name}
                            </button>
                            <p className="mt-0.5 truncate font-mono text-[11px] text-ink-muted">
                              {product.categoryName} · .{product.fileType} · {formatBytes(product.fileSize)}
                            </p>
                            {product.status === "rejected" && product.rejectionReason ? (
                              <p className="mt-1 line-clamp-2 text-xs leading-snug text-danger">
                                <span className="font-semibold">Notes: </span>
                                {product.rejectionReason}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </Td>
                      <Td>
                        <p className="max-w-[160px] truncate text-sm font-medium text-ink">
                          {product.seller?.name || product.seller?.ownerName || "Unknown seller"}
                        </p>
                        {product.sellerEmail ? (
                          <p className="max-w-[180px] truncate font-mono text-[11px] text-ink-muted">{product.sellerEmail}</p>
                        ) : null}
                      </Td>
                      <Td>
                        <span className="font-mono text-sm font-semibold text-ink">
                          {formatUsd(product.effectivePrice)}
                        </span>
                        {product.discountPrice ? (
                          <p className="font-mono text-[10px] text-ink-muted line-through">{formatUsd(product.price)}</p>
                        ) : null}
                      </Td>
                      <Td>
                        <span className="font-mono text-sm text-ink">{formatNumber(product.totalSales)}</span>
                      </Td>
                      <Td>
                        <StatusBadge status={product.status} />
                      </Td>
                      <Td>
                        <span className="whitespace-nowrap font-mono text-xs text-ink-muted">
                          {formatDate(product.createdAt)}
                        </span>
                      </Td>
                      <Td className="text-right">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setDetail(product)}
                            aria-label={`Review ${product.name}`}
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            Review
                          </Button>
                          {isPending ? (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => void approve(product)}
                              loading={busy}
                              aria-label={`Approve ${product.name}`}
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              Approve
                            </Button>
                          ) : null}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteTarget(product)}
                            disabled={busy}
                            title="Delete product"
                            aria-label={`Delete ${product.name}`}
                            className="text-ink-muted hover:text-danger"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </Button>
                        </div>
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
        <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Rejecting a listing requires a reason — sellers see it on their product and can edit &amp; resubmit. Products with
        paid orders can&apos;t be deleted, only archived, so buyers keep download access.
      </p>

      {/* ── Review modal ─────────────────────────────────────────────── */}
      <Modal
        open={Boolean(detail)}
        onClose={() => {
          if (!actionBusyId) setDetail(null);
        }}
        title={detail ? detail.name : "Product details"}
        description={
          detail
            ? `Submitted ${formatDate(detail.createdAt)} by ${detail.seller?.name || detail.seller?.ownerName || "Unknown seller"}${detail.sellerEmail ? ` (${detail.sellerEmail})` : ""}`
            : undefined
        }
        size="xl"
        footer={
          detail ? (
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setDetail(null);
                  setDeleteTarget(detail);
                }}
                disabled={Boolean(actionBusyId)}
                className="text-ink-muted hover:text-danger"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Delete permanently
              </Button>
              <div className="flex flex-wrap items-center gap-2">
                {detail.status !== "pending" && detail.status !== "approved" ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => void approve(detail)}
                    loading={actionBusyId === detail.id}
                    disabled={Boolean(actionBusyId)}
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Approve &amp; publish
                  </Button>
                ) : null}
                {detail.status !== "archived" ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setArchiveTarget(detail)}
                    disabled={Boolean(actionBusyId)}
                  >
                    <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                    Archive
                  </Button>
                ) : null}
                {detail.status !== "rejected" ? (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => openReject(detail)}
                    disabled={Boolean(actionBusyId)}
                  >
                    <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    Reject
                  </Button>
                ) : null}
                {detail.status === "pending" ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => void approve(detail)}
                    loading={actionBusyId === detail.id}
                    disabled={Boolean(actionBusyId)}
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Approve &amp; publish
                  </Button>
                ) : null}
              </div>
            </div>
          ) : undefined
        }
      >
        {detail ? (
          <div className="space-y-5">
            {/* Summary header */}
            <div className="flex flex-col gap-4 rounded-xl border border-line bg-paper/60 p-4 sm:flex-row">
              <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl border border-line bg-paper sm:w-56">
                {detail.thumbnail?.url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={detail.thumbnail.url} alt={detail.name} className="h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full w-full items-center justify-center font-mono text-[10px] uppercase tracking-widest text-ink-muted">
                    No thumbnail
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={detail.status} />
                  <span className="font-mono text-[11px] text-ink-muted">
                    {detail.categoryName} · .{detail.fileType.toUpperCase()}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-ink">{detail.shortDescription}</p>
                <div className="mt-3 flex flex-wrap items-end gap-x-4 gap-y-2">
                  <span className="font-display text-2xl font-bold leading-none tracking-tight text-ink">
                    {formatUsd(detail.effectivePrice)}
                  </span>
                  {detail.discountPrice ? (
                    <span className="font-mono text-sm text-ink-muted line-through">{formatUsd(detail.price)}</span>
                  ) : null}
                  <span className="inline-flex items-center gap-1.5 text-sm text-ink-muted">
                    <Star className="h-4 w-4 fill-current text-butter" aria-hidden="true" />
                    {detail.ratingCount > 0 ? (
                      <>
                        <span className="font-mono font-semibold text-ink">{detail.ratingAvg.toFixed(1)}</span> (
                        {detail.ratingCount} review{detail.ratingCount === 1 ? "" : "s"})
                      </>
                    ) : (
                      "No reviews yet"
                    )}
                  </span>
                  <span className="font-mono text-xs text-ink-muted">{formatNumber(detail.totalSales)} sold</span>
                </div>
                {detail.tags?.length ? (
                  <ul className="mt-3 flex flex-wrap gap-1.5">
                    {detail.tags.map((tag) => (
                      <li
                        key={tag}
                        className="rounded-full border border-ink/15 bg-surface px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
                      >
                        {tag}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </div>

            {detail.status === "rejected" && detail.rejectionReason ? (
              <div className="flex items-start gap-2.5 rounded-xl border border-danger/25 bg-danger/10 px-4 py-3 text-sm leading-relaxed text-danger">
                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  <span className="font-semibold">Rejection reason on file: </span>
                  {detail.rejectionReason}
                </span>
              </div>
            ) : null}

            {/* Details grid */}
            <div className="grid gap-5 lg:grid-cols-2">
              <div>
                <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                  Listing details
                </h3>
                <dl className="mt-2">
                  <DetailRow label="Seller">
                    <Link
                      href={`/dashboard/admin/users/${detail.seller?.id || ""}`}
                      className="font-semibold text-primary underline-offset-4 hover:underline"
                    >
                      {detail.seller?.name || detail.seller?.ownerName || "Unknown seller"}
                    </Link>
                  </DetailRow>
                  <DetailRow label="Seller email">
                    <span className="font-mono text-xs">{detail.sellerEmail || "—"}</span>
                  </DetailRow>
                  <DetailRow label="Slug">
                    <span className="font-mono text-xs">{detail.slug}</span>
                  </DetailRow>
                  <DetailRow label="Submitted">{formatDateTime(detail.createdAt)}</DetailRow>
                  <DetailRow label="Last updated">{formatDateTime(detail.updatedAt)}</DetailRow>
                  <DetailRow label="Approved">
                    {detail.approvedAt ? formatDateTime(detail.approvedAt) : "Not approved yet"}
                  </DetailRow>
                </dl>
              </div>
              <div>
                <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                  Private file
                </h3>
                <dl className="mt-2">
                  <DetailRow label="File name">
                    <span className="break-all font-mono text-xs">{detail.fileName || "—"}</span>
                  </DetailRow>
                  <DetailRow label="Format">
                    <span className="font-mono text-xs uppercase">.{detail.file?.format || detail.fileType}</span>
                  </DetailRow>
                  <DetailRow label="Size">
                    <span className="font-mono text-xs">{formatBytes(detail.file?.bytes ?? detail.fileSize)}</span>
                  </DetailRow>
                  <DetailRow label="Storage">Private (signed links only)</DetailRow>
                  <DetailRow label="Updates published">{detail.updates?.length || 0}</DetailRow>
                  <DetailRow label="Live page">
                    {detail.status === "approved" ? (
                      <Link
                        href={`/products/${detail.slug}`}
                        className="font-semibold text-primary underline-offset-4 hover:underline"
                      >
                        Open product page
                      </Link>
                    ) : (
                      <span className="text-xs text-ink-muted">Hidden until approved</span>
                    )}
                  </DetailRow>
                </dl>
              </div>
            </div>

            {/* Full description */}
            <div>
              <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                Full description
              </h3>
              <div className="mt-2 max-h-64 overflow-y-auto whitespace-pre-line rounded-xl border border-line bg-surface px-4 py-3.5 text-sm leading-relaxed text-ink thin-scrollbar">
                {detail.fullDescription}
              </div>
            </div>

            {/* Preview images */}
            {detail.previewImages?.length ? (
              <div>
                <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                  Preview images ({detail.previewImages.length})
                </h3>
                <ul className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {detail.previewImages.map((image, index) => (
                    <li
                      key={`${image.url}-${index}`}
                      className="relative aspect-[4/3] overflow-hidden rounded-xl border border-line bg-paper"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={image.url}
                        alt={`${detail.name} preview ${index + 1}`}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {/* Updates */}
            {detail.updates?.length ? (
              <div>
                <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                  Published updates ({detail.updates.length})
                </h3>
                <ul className="mt-2 space-y-2">
                  {detail.updates.map((update) => (
                    <li key={update.id} className="rounded-xl border border-line bg-paper/60 px-4 py-3 text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md border border-ink bg-ink px-1.5 py-0.5 font-mono text-[10px] font-bold text-paper">
                          v{update.version}
                        </span>
                        <span className="font-medium text-ink">{update.title}</span>
                        <span className="font-mono text-[11px] text-ink-muted">{formatDate(update.createdAt)}</span>
                      </div>
                      {update.notes ? (
                        <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-ink-muted">{update.notes}</p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>

      {/* ── Reject modal ─────────────────────────────────────────────── */}
      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => {
          if (!rejectBusy) setRejectTarget(null);
        }}
        title="Reject this product"
        description={
          rejectTarget
            ? `Tell ${rejectTarget.seller?.name || "the seller"} what needs to change in "${rejectTarget.name}". They'll see your notes and can edit & resubmit.`
            : undefined
        }
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setRejectTarget(null)} disabled={rejectBusy}>
              Cancel
            </Button>
            <Button variant="danger" type="submit" form="reject-product-form" loading={rejectBusy}>
              {!rejectBusy ? <XCircle className="h-4 w-4" aria-hidden="true" /> : null}
              Reject product
            </Button>
          </>
        }
      >
        <form id="reject-product-form" onSubmit={submitReject} noValidate className="space-y-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="product-reject-reason">Reason for rejection</Label>
              <span className="mb-1.5 font-mono text-[10px] text-ink-muted">{rejectReason.trim().length}/500</span>
            </div>
            <Textarea
              id="product-reject-reason"
              name="reason"
              rows={4}
              placeholder="e.g. The preview images don't match the product, and the ZIP file is missing the Figma source. Please fix and resubmit."
              value={rejectReason}
              onChange={(event) => {
                setRejectReason(event.target.value);
                if (rejectError) setRejectError("");
              }}
              maxLength={500}
              disabled={rejectBusy}
              aria-invalid={rejectError ? true : undefined}
              autoFocus
            />
            <FieldError message={rejectError} />
            <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
              Be specific about what to fix. The seller sees this on their product and in the edit form.
            </p>
          </div>
        </form>
      </Modal>

      {/* ── Archive confirm ──────────────────────────────────────────── */}
      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onClose={() => {
          if (!confirmBusy) setArchiveTarget(null);
        }}
        onConfirm={() => void confirmArchive()}
        title="Archive this product?"
        description={
          archiveTarget
            ? `${archiveTarget.name} will be hidden from the marketplace and search. Buyers who already paid keep their downloads, and the seller can resubmit it by editing the listing.`
            : ""
        }
        confirmLabel="Archive product"
        variant="primary"
        loading={confirmBusy}
      />

      {/* ── Delete confirm ───────────────────────────────────────────── */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!confirmBusy) setDeleteTarget(null);
        }}
        onConfirm={() => void confirmDelete()}
        title="Delete this product permanently?"
        description={
          deleteTarget
            ? deleteTarget.totalSales > 0
              ? `${deleteTarget.name} has paid sales, so it can't be permanently deleted. Archive it instead to hide it from the marketplace while keeping buyers' download access.`
              : `${deleteTarget.name} and its uploaded files will be permanently removed. This can't be undone.`
            : ""
        }
        confirmLabel={deleteTarget && deleteTarget.totalSales > 0 ? "Archive instead" : "Delete permanently"}
        variant="danger"
        loading={confirmBusy}
      />
    </div>
  );
}

export default function AdminProductsPage() {
  return (
    <Suspense fallback={<ProductsFallback />}>
      <AdminProductsContent />
    </Suspense>
  );
}
