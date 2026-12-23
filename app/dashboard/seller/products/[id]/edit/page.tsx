"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ExternalLink, PackageSearch, TriangleAlert } from "lucide-react";
import type { SellerProduct } from "@/lib/types";
import { ApiError, api } from "@/lib/api";
import { DashboardHeading } from "@/components/dashboard/page-heading";
import { DashboardError } from "@/components/dashboard/feedback";
import { ProductForm } from "@/components/seller/product-form";
import { StatusBadge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

function EditSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading product">
      <div className="space-y-2">
        <Skeleton className="h-9 w-72 max-w-full" />
        <Skeleton className="h-4 w-[30rem] max-w-full" />
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          {[0, 1, 2].map((index) => (
            <div key={index} className="card-base space-y-4 p-6">
              <Skeleton className="h-6 w-36" />
              <Skeleton className="h-11 w-full rounded-[10px]" />
              <Skeleton className="h-24 w-full rounded-[10px]" />
              <div className="grid gap-4 sm:grid-cols-2">
                <Skeleton className="h-11 w-full rounded-[10px]" />
                <Skeleton className="h-11 w-full rounded-[10px]" />
              </div>
            </div>
          ))}
        </div>
        <div className="card-base h-fit space-y-3 p-5">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="mt-4 h-12 w-full rounded-[10px]" />
        </div>
      </div>
    </div>
  );
}

export default function SellerEditProductPage() {
  const params = useParams<{ id: string }>();
  const productId = params?.id || "";

  const [product, setProduct] = useState<SellerProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    if (!productId) return;
    setLoading(true);
    setError("");
    setNotFound(false);
    try {
      const { data } = await api.get<SellerProduct>(`/api/seller/products/${productId}`);
      setProduct(data);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 404 || err.status === 400)) {
        setNotFound(true);
      } else {
        setError(err instanceof Error ? err.message : "");
      }
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  if (loading && !product && !notFound) return <EditSkeleton />;

  if (notFound) {
    return (
      <div className="space-y-6">
        <DashboardHeading title="Product not found" description="We couldn't find a product with that id in your store." />
        <div className="card-base flex flex-col items-center px-6 py-14 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-ink/15 bg-paper text-ink">
            <PackageSearch className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 font-display text-xl font-bold tracking-tight text-ink">This listing doesn&apos;t exist</h2>
          <p className="mt-1.5 max-w-md text-sm leading-relaxed text-ink-muted">
            It may have been deleted, or it belongs to another seller. Head back to your catalog to pick a product to edit.
          </p>
          <Link href="/dashboard/seller/products" className={cn(buttonVariants({ variant: "primary", size: "md" }), "mt-5")}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to my products
          </Link>
        </div>
      </div>
    );
  }

  if (error && !product) {
    return (
      <div className="space-y-6">
        <DashboardHeading title="Edit product" description="Update your listing details, media and files." />
        <DashboardError
          title="We couldn't load this product"
          message={error}
          onRetry={() => setReloadKey((value) => value + 1)}
          retrying={loading}
        />
      </div>
    );
  }

  if (!product) return null;

  const isApproved = product.status === "approved";

  return (
    <div className="space-y-6">
      <DashboardHeading
        title="Edit product"
        description="Changes are saved to your listing and sent back to admin review before they appear on the marketplace."
        actions={
          <>
            <Link href="/dashboard/seller/products" className={buttonVariants({ variant: "ghost", size: "md" })}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to products
            </Link>
            {isApproved ? (
              <Link
                href={`/products/${product.slug}`}
                className={buttonVariants({ variant: "secondary", size: "md" })}
              >
                View live page
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : null}
          </>
        }
      />

      <div className="card-base flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">Editing</p>
          <p className="mt-0.5 truncate font-display text-lg font-bold tracking-tight text-ink">{product.name}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={product.status} />
          <span className="font-mono text-[11px] text-ink-muted">
            {product.categoryName} · .{product.fileType}
          </span>
        </div>
      </div>

      {product.status === "rejected" ? (
        <div className="flex items-start gap-2.5 rounded-2xl border border-danger/30 bg-danger/10 px-4 py-3.5 text-sm leading-relaxed text-danger">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            <span className="font-semibold">Reviewer notes: </span>
            {product.rejectionReason || "No reason was provided. Make the requested changes and resubmit."}
          </span>
        </div>
      ) : null}

      {product.status === "pending" ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-warning/30 bg-warning/10 px-4 py-3.5 text-sm leading-relaxed text-ink sm:flex-row sm:items-center sm:justify-between">
          <span className="flex items-start gap-2.5">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
            This product is waiting for admin review. Saving your edits updates the pending listing.
          </span>
          <Button variant="ghost" size="sm" onClick={() => void load()} loading={loading}>
            Refresh status
          </Button>
        </div>
      ) : null}

      {product.status === "archived" ? (
        <div className="flex items-start gap-2.5 rounded-2xl border border-ink/15 bg-paper px-4 py-3.5 text-sm leading-relaxed text-ink-muted">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-ink" aria-hidden="true" />
          This product is archived and hidden from the marketplace. Saving your changes resubmits it for admin review.
        </div>
      ) : null}

      <ProductForm key={product.id} mode="edit" product={product} />
    </div>
  );
}
