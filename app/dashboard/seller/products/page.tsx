"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Archive,
  ArchiveRestore,
  ExternalLink,
  Megaphone,
  Package,
  Pencil,
  PlusCircle,
  RefreshCw,
  Search,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";
import type { Meta, ProductStatus, SellerProduct } from "@/lib/types";
import { ApiError, api, withQuery } from "@/lib/api";
import { formatDate, formatNumber, formatUsd } from "@/lib/format";
import { getErrorMessage } from "@/lib/utils";
import { DashboardHeading } from "@/components/dashboard/page-heading";
import { DashboardError, Thumb } from "@/components/dashboard/feedback";
import { Pagination } from "@/components/shared/pagination";
import { RatingStars } from "@/components/shared/rating-stars";
import { StatusBadge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FieldError, Input, Label, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { TableSkeleton } from "@/components/ui/skeleton";
import { FilterBar, TableCard, TBody, Td, Th, THead, TableEmpty, Tr } from "@/components/dashboard/table";

const PAGE_LIMIT = 10;

const STATUS_OPTIONS: { value: "" | ProductStatus; label: string }[] = [
  { value: "", label: "All statuses" },
  { value: "approved", label: "Approved" },
  { value: "pending", label: "Pending review" },
  { value: "rejected", label: "Rejected" },
  { value: "archived", label: "Archived" },
];

export default function SellerProductsPage() {
  const [status, setStatus] = useState<"" | ProductStatus>("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<SellerProduct[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<SellerProduct | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SellerProduct | null>(null);
  const [confirming, setConfirming] = useState(false);

  // ── Publish update modal ─────────────────────────────────────────────
  const [updateTarget, setUpdateTarget] = useState<SellerProduct | null>(null);
  const [updateVersion, setUpdateVersion] = useState("");
  const [updateTitle, setUpdateTitle] = useState("");
  const [updateNotes, setUpdateNotes] = useState("");
  const [updateErrors, setUpdateErrors] = useState<{ version?: string; title?: string; notes?: string }>({});
  const [publishing, setPublishing] = useState(false);

  // Debounce the search box; changing filters always jumps back to page 1.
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
        withQuery("/api/seller/products", {
          status: status || undefined,
          search: search || undefined,
          page,
          limit: PAGE_LIMIT,
        }),
      );
      setItems(Array.isArray(data) ? data : []);
      setMeta(responseMeta ?? null);
    } catch (err) {
      setError(getErrorMessage(err, "We could not load your products."));
    } finally {
      setLoading(false);
      setLoaded(true);
    }
  }, [status, search, page]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const changeStatus = (value: string) => {
    setStatus(value as "" | ProductStatus);
    setPage(1);
  };

  const clearFilters = () => {
    setStatus("");
    setSearchInput("");
    setSearch("");
    setPage(1);
  };

  const hasFilters = Boolean(status || searchInput.trim());

  // ── Archive ──────────────────────────────────────────────────────────
  const confirmArchive = async () => {
    if (!archiveTarget) return;
    setConfirming(true);
    setBusyId(archiveTarget.id);
    try {
      const { data } = await api.post<SellerProduct>(`/api/seller/products/${archiveTarget.id}/archive`);
      setItems((previous) => previous.map((item) => (item.id === archiveTarget.id ? { ...item, ...data } : item)));
      toast.success("Product archived", { description: `${archiveTarget.name} is hidden from the marketplace.` });
      setArchiveTarget(null);
      if (status && status !== "archived") setReloadKey((value) => value + 1);
    } catch (err) {
      toast.error("Could not archive product", { description: getErrorMessage(err) });
    } finally {
      setConfirming(false);
      setBusyId(null);
    }
  };

  // ── Delete ───────────────────────────────────────────────────────────
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setConfirming(true);
    setBusyId(deleteTarget.id);
    try {
      const { data } = await api.delete<{ id: string; deleted?: boolean; archived?: boolean }>(
        `/api/seller/products/${deleteTarget.id}`,
      );
      if (data?.archived) {
        setItems((previous) =>
          previous.map((item) => (item.id === deleteTarget.id ? { ...item, status: "archived" } : item)),
        );
        toast.info("Product archived instead of deleted", {
          description: "It already has paid sales, so buyers keep their download access.",
        });
        setDeleteTarget(null);
        if (status && status !== "archived") setReloadKey((value) => value + 1);
      } else {
        toast.success("Product deleted", { description: `${deleteTarget.name} was removed permanently.` });
        setDeleteTarget(null);
        if (items.length === 1 && page > 1) setPage((value) => value - 1);
        else setReloadKey((value) => value + 1);
      }
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "";
      const message = getErrorMessage(err, "We could not delete this product.");
      toast.error(code === "PRODUCT_HAS_SALES" ? "This product has paid orders" : "Could not delete product", {
        description: message,
      });
      setDeleteTarget(null);
    } finally {
      setConfirming(false);
      setBusyId(null);
    }
  };

  // ── Publish update ───────────────────────────────────────────────────
  const openUpdate = (product: SellerProduct) => {
    setUpdateTarget(product);
    setUpdateVersion("");
    setUpdateTitle("");
    setUpdateNotes("");
    setUpdateErrors({});
  };

  const submitUpdate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!updateTarget) return;
    const nextErrors: { version?: string; title?: string; notes?: string } = {};
    const version = updateVersion.trim();
    const title = updateTitle.trim();
    const notes = updateNotes.trim();
    if (version.length > 24) nextErrors.version = "Version must be 24 characters or fewer.";
    if (title.length < 3) nextErrors.title = "Give the update a short title (at least 3 characters).";
    else if (title.length > 120) nextErrors.title = "Title must be 120 characters or fewer.";
    if (notes.length > 2000) nextErrors.notes = "Notes must be 2000 characters or fewer.";
    setUpdateErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setPublishing(true);
    try {
      const { data } = await api.post<SellerProduct>(`/api/seller/products/${updateTarget.id}/updates`, {
        version: version || undefined,
        title,
        notes,
      });
      setItems((previous) => previous.map((item) => (item.id === updateTarget.id ? { ...item, ...data } : item)));
      toast.success("Update published", { description: "Buyers who own this product will see it in their library." });
      setUpdateTarget(null);
    } catch (err) {
      const message = getErrorMessage(err, "We could not publish this update.");
      setUpdateErrors({ title: message });
      toast.error("Update not published", { description: message });
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="space-y-6">
      <DashboardHeading
        title="My products"
        description="Submit new products, track admin review, edit listings and publish updates for the buyers who own them."
        actions={
          <Link href="/dashboard/seller/products/add" className={buttonVariants({ variant: "primary", size: "md" })}>
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            Add product
          </Link>
        }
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
            placeholder="Search your products…"
            aria-label="Search your products"
            className="pl-10"
          />
        </div>
        <div className="w-full sm:w-48">
          <Select value={status} onChange={(event) => changeStatus(event.target.value)} aria-label="Filter by product status">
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
          title="We couldn't load your products"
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
              <Th>Product</Th>
              <Th>Price</Th>
              <Th>Sales</Th>
              <Th>Rating</Th>
              <Th>Status</Th>
              <Th>Submitted</Th>
              <Th className="text-right">Actions</Th>
            </THead>
            <TBody>
              {items.length === 0 ? (
                <TableEmpty colSpan={7}>
                  <div className="mx-auto flex max-w-sm flex-col items-center gap-2">
                    <Package className="h-6 w-6 text-ink-muted" aria-hidden="true" />
                    <p className="font-medium text-ink">{hasFilters ? "No products match these filters" : "No products yet"}</p>
                    <p className="text-sm text-ink-muted">
                      {hasFilters
                        ? "Try a different status or search term."
                        : "Add your first digital product — it will be reviewed by an admin and published to the marketplace."}
                    </p>
                    {hasFilters ? (
                      <Button variant="secondary" size="sm" onClick={clearFilters} className="mt-1">
                        Clear filters
                      </Button>
                    ) : (
                      <Link href="/dashboard/seller/products/add" className={buttonVariants({ variant: "primary", size: "sm" })}>
                        <PlusCircle className="h-4 w-4" aria-hidden="true" />
                        Add product
                      </Link>
                    )}
                  </div>
                </TableEmpty>
              ) : (
                items.map((product) => {
                  const busy = busyId === product.id;
                  const isApproved = product.status === "approved";
                  return (
                    <Tr key={product.id}>
                      <Td>
                        <div className="flex items-start gap-3">
                          <Thumb src={product.thumbnail?.url} alt={product.name} className="h-14 w-16" />
                          <div className="min-w-0 max-w-[300px]">
                            {isApproved ? (
                              <Link
                                href={`/products/${product.slug}`}
                                className="font-display text-[15px] font-bold leading-snug tracking-tight text-ink transition-colors hover:text-primary"
                              >
                                {product.name}
                              </Link>
                            ) : (
                              <span className="font-display text-[15px] font-bold leading-snug tracking-tight text-ink">
                                {product.name}
                              </span>
                            )}
                            <p className="mt-0.5 truncate font-mono text-[11px] text-ink-muted">
                              {product.categoryName} · .{product.fileType}
                            </p>
                            {product.updates && product.updates.length > 0 ? (
                              <p className="mt-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-primary">
                                {product.updates.length} update{product.updates.length === 1 ? "" : "s"} published
                              </p>
                            ) : null}
                            {product.status === "rejected" ? (
                              <div className="mt-2 flex items-start gap-2 rounded-lg border border-danger/25 bg-danger/10 px-2.5 py-2 text-xs leading-relaxed text-danger">
                                <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span>
                                  <span className="font-semibold">Reviewer notes: </span>
                                  {product.rejectionReason || "No reason was provided. Edit the listing to resubmit it."}
                                </span>
                              </div>
                            ) : null}
                            {product.status === "pending" ? (
                              <p className="mt-1.5 inline-flex items-center gap-1 text-xs text-ink-muted">
                                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                                Waiting for admin review
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </Td>
                      <Td>
                        <span className="font-mono text-sm font-semibold text-ink">{formatUsd(product.effectivePrice)}</span>
                        {product.discountPrice ? (
                          <p className="mt-0.5 font-mono text-[10px] text-ink-muted line-through">{formatUsd(product.price)}</p>
                        ) : null}
                      </Td>
                      <Td>
                        <span className="font-mono text-sm text-ink">{formatNumber(product.totalSales)}</span>
                      </Td>
                      <Td>
                        <RatingStars rating={product.ratingAvg} count={product.ratingCount} size="sm" />
                      </Td>
                      <Td>
                        <StatusBadge status={product.status} />
                      </Td>
                      <Td>
                        <span className="font-mono text-xs text-ink-muted">{formatDate(product.createdAt)}</span>
                      </Td>
                      <Td className="text-right">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          {isApproved ? (
                            <Link
                              href={`/products/${product.slug}`}
                              className={buttonVariants({ variant: "ghost", size: "sm" })}
                              title="View public page"
                              aria-label={`View ${product.name} on the marketplace`}
                            >
                              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                              View
                            </Link>
                          ) : null}
                          <Link
                            href={`/dashboard/seller/products/${product.id}/edit`}
                            className={buttonVariants({ variant: "secondary", size: "sm" })}
                            title={product.status === "archived" ? "Edit to resubmit for review" : "Edit product"}
                          >
                            {product.status === "archived" ? (
                              <ArchiveRestore className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            {product.status === "archived" ? "Resubmit" : "Edit"}
                          </Link>
                          {isApproved ? (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => openUpdate(product)}
                              title="Publish an update for buyers"
                            >
                              <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
                              Update
                            </Button>
                          ) : null}
                          {product.status !== "archived" ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setArchiveTarget(product)}
                              disabled={busy}
                              title="Archive product"
                              aria-label={`Archive ${product.name}`}
                            >
                              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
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

      {/* Archive confirm */}
      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        onConfirm={() => void confirmArchive()}
        title="Archive this product?"
        description={
          archiveTarget
            ? `${archiveTarget.name} will be hidden from the marketplace and search. Buyers who already paid keep their downloads, and you can resubmit it any time by editing it.`
            : ""
        }
        confirmLabel="Archive product"
        variant="primary"
        loading={confirming}
      />

      {/* Delete confirm */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
        title="Delete this product?"
        description={
          deleteTarget
            ? deleteTarget.totalSales > 0
              ? `${deleteTarget.name} has paid sales, so it can't be permanently deleted — it will be archived instead to keep buyers' download access.`
              : `${deleteTarget.name} and its uploaded files will be permanently removed. This can't be undone.`
            : ""
        }
        confirmLabel={deleteTarget && deleteTarget.totalSales > 0 ? "Archive instead" : "Delete permanently"}
        variant="danger"
        loading={confirming}
      />

      {/* Publish update modal */}
      <Modal
        open={Boolean(updateTarget)}
        onClose={publishing ? () => undefined : () => setUpdateTarget(null)}
        title="Publish a product update"
        description={
          updateTarget
            ? `Let buyers of ${updateTarget.name} know about new files or fixes. They'll see an "Updated" badge in their library.`
            : undefined
        }
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setUpdateTarget(null)} disabled={publishing}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="publish-update-form" loading={publishing}>
              {!publishing ? <Megaphone className="h-4 w-4" aria-hidden="true" /> : null}
              Publish update
            </Button>
          </>
        }
      >
        <form id="publish-update-form" onSubmit={submitUpdate} noValidate className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-[160px_minmax(0,1fr)]">
            <div>
              <Label htmlFor="update-version">Version</Label>
              <Input
                id="update-version"
                name="version"
                placeholder={`1.0.${(updateTarget?.updates?.length || 0) + 1}`}
                value={updateVersion}
                onChange={(event) => {
                  setUpdateVersion(event.target.value);
                  if (updateErrors.version) setUpdateErrors((previous) => ({ ...previous, version: undefined }));
                }}
                maxLength={24}
                disabled={publishing}
                aria-invalid={updateErrors.version ? true : undefined}
                className="font-mono"
              />
              <FieldError message={updateErrors.version} />
              <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">Leave blank to auto-number.</p>
            </div>
            <div>
              <Label htmlFor="update-title">Update title</Label>
              <Input
                id="update-title"
                name="title"
                placeholder="e.g. Added dark-mode screens and 12 new components"
                value={updateTitle}
                onChange={(event) => {
                  setUpdateTitle(event.target.value);
                  if (updateErrors.title) setUpdateErrors((previous) => ({ ...previous, title: undefined }));
                }}
                maxLength={120}
                disabled={publishing}
                aria-invalid={updateErrors.title ? true : undefined}
              />
              <FieldError message={updateErrors.title} />
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="update-notes">Release notes</Label>
              <span className="mb-1.5 font-mono text-[10px] text-ink-muted">{updateNotes.length}/2000</span>
            </div>
            <Textarea
              id="update-notes"
              name="notes"
              rows={5}
              placeholder="What changed in this version? Mention new files, fixes and anything buyers need to re-download."
              value={updateNotes}
              onChange={(event) => {
                setUpdateNotes(event.target.value);
                if (updateErrors.notes) setUpdateErrors((previous) => ({ ...previous, notes: undefined }));
              }}
              maxLength={2000}
              disabled={publishing}
              aria-invalid={updateErrors.notes ? true : undefined}
            />
            <FieldError message={updateErrors.notes} />
          </div>
          <p className="text-xs leading-relaxed text-ink-muted">
            Updates don&apos;t change the product&apos;s review status. Buyers who purchased before this update will see it
            highlighted as new in their library.
          </p>
        </form>
      </Modal>
    </div>
  );
}
