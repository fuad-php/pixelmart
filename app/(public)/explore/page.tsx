"use client";

import { Suspense, useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Filter, RefreshCw, Search, SlidersHorizontal, Sparkles, TriangleAlert, X } from "lucide-react";
import type { Category, Meta, Product } from "@/lib/types";
import { api, withQuery } from "@/lib/api";
import { FALLBACK_CATEGORIES, FILE_TYPES, PRICE_PRESETS, RATING_OPTIONS, SORT_OPTIONS } from "@/lib/constants";
import { formatNumber } from "@/lib/format";
import { cn, getErrorMessage } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { ProductGrid } from "@/components/products/product-grid";
import { ProductGridSkeleton } from "@/components/ui/skeleton";
import { Pagination } from "@/components/shared/pagination";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";

interface Filters {
  q: string;
  category: string;
  minPrice: string;
  maxPrice: string;
  rating: string;
  fileType: string;
  sort: string;
  page: number;
}

function FiltersPanel({
  filters,
  categories,
  onPatch,
  onClear,
}: {
  filters: Filters;
  categories: Category[];
  onPatch: (patch: Record<string, string | null>) => void;
  onClear: () => void;
}) {
  const [minInput, setMinInput] = useState(filters.minPrice);
  const [maxInput, setMaxInput] = useState(filters.maxPrice);

  useEffect(() => setMinInput(filters.minPrice), [filters.minPrice]);
  useEffect(() => setMaxInput(filters.maxPrice), [filters.maxPrice]);

  const applyPrice = (min: string, max: string) => {
    onPatch({ minPrice: min || null, maxPrice: max || null });
  };

  const submitPrice = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanMin = minInput.trim() === "" ? "" : String(Math.max(0, Number(minInput) || 0));
    const cleanMax = maxInput.trim() === "" ? "" : String(Math.max(0, Number(maxInput) || 0));
    if (cleanMin && cleanMax && Number(cleanMin) > Number(cleanMax)) {
      applyPrice(cleanMax, cleanMin);
      return;
    }
    applyPrice(cleanMin, cleanMax);
  };

  const activeCategories = categories.filter((category) => category.active !== false);

  return (
    <div className="space-y-7">
      <div className="flex items-center justify-between gap-3">
        <p className="inline-flex items-center gap-2 font-display text-lg font-bold tracking-tight text-ink">
          <SlidersHorizontal className="h-4 w-4 text-primary" aria-hidden="true" />
          Filters
        </p>
        <button
          type="button"
          onClick={onClear}
          className="text-sm font-semibold text-primary underline-offset-4 hover:underline disabled:opacity-40"
          disabled={!filters.category && !filters.minPrice && !filters.maxPrice && !filters.rating && !filters.fileType}
        >
          Clear all
        </button>
      </div>

      {/* Category */}
      <fieldset>
        <legend className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">Category</legend>
        <div className="mt-3 space-y-1">
          <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-2 text-sm transition-colors hover:bg-surface">
            <input
              type="radio"
              name="category"
              checked={!filters.category}
              onChange={() => onPatch({ category: null })}
              className="h-4 w-4 accent-[#2B2AD6]"
            />
            <span className={cn("font-medium", !filters.category ? "text-ink" : "text-ink-muted")}>All categories</span>
          </label>
          {activeCategories.map((category) => {
            const checked = filters.category === category.slug;
            return (
              <label
                key={category.slug}
                className={cn(
                  "flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-2 text-sm transition-colors hover:bg-surface",
                  checked && "bg-surface shadow-[inset_0_0_0_1px_rgba(21,21,21,0.12)]",
                )}
              >
                <input
                  type="radio"
                  name="category"
                  checked={checked}
                  onChange={() => onPatch({ category: category.slug })}
                  className="h-4 w-4 accent-[#2B2AD6]"
                />
                <span className={cn(checked ? "font-semibold text-ink" : "text-ink-muted")}>{category.name}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Price */}
      <fieldset>
        <legend className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">Price (USD)</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {PRICE_PRESETS.map((preset) => {
            const active = filters.minPrice === preset.min && filters.maxPrice === preset.max;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() =>
                  active
                    ? onPatch({ minPrice: null, maxPrice: null })
                    : onPatch({ minPrice: preset.min || null, maxPrice: preset.max || null })
                }
                aria-pressed={active}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                  active ? "border-ink bg-lime text-ink" : "border-ink/15 bg-surface text-ink-muted hover:border-ink hover:text-ink",
                )}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
        <form onSubmit={submitPrice} className="mt-3 flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <Label htmlFor="filter-min" className="text-xs text-ink-muted">
              Min $
            </Label>
            <Input
              id="filter-min"
              type="number"
              min={0}
              step="1"
              inputMode="numeric"
              placeholder="0"
              value={minInput}
              onChange={(event) => setMinInput(event.target.value)}
              className="h-10"
            />
          </div>
          <span className="pb-2.5 text-ink-muted" aria-hidden="true">
            –
          </span>
          <div className="min-w-0 flex-1">
            <Label htmlFor="filter-max" className="text-xs text-ink-muted">
              Max $
            </Label>
            <Input
              id="filter-max"
              type="number"
              min={0}
              step="1"
              inputMode="numeric"
              placeholder="Any"
              value={maxInput}
              onChange={(event) => setMaxInput(event.target.value)}
              className="h-10"
            />
          </div>
          <Button type="submit" variant="secondary" size="sm" className="h-10 px-3">
            Go
          </Button>
        </form>
      </fieldset>

      {/* Rating */}
      <fieldset>
        <legend className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">Rating</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {RATING_OPTIONS.map((option) => {
            const active = filters.rating === option.value;
            return (
              <button
                key={option.label}
                type="button"
                onClick={() => onPatch({ rating: option.value || null })}
                aria-pressed={active}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                  active ? "border-ink bg-lime text-ink" : "border-ink/15 bg-surface text-ink-muted hover:border-ink hover:text-ink",
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* File type */}
      <div>
        <Label htmlFor="filter-filetype" className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
          File type
        </Label>
        <Select
          id="filter-filetype"
          value={filters.fileType}
          onChange={(event) => onPatch({ fileType: event.target.value || null })}
          className="mt-2"
        >
          <option value="">Any file type</option>
          {FILE_TYPES.map((type) => (
            <option key={type} value={type}>
              .{type.toUpperCase()}
            </option>
          ))}
        </Select>
      </div>
    </div>
  );
}

function ExploreContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const filters = useMemo<Filters>(() => {
    const pageNumber = Number(searchParams.get("page") || "1");
    return {
      q: searchParams.get("q") || "",
      category: searchParams.get("category") || "",
      minPrice: searchParams.get("minPrice") || "",
      maxPrice: searchParams.get("maxPrice") || "",
      rating: searchParams.get("rating") || "",
      fileType: searchParams.get("fileType") || "",
      sort: searchParams.get("sort") || "newest",
      page: Number.isFinite(pageNumber) && pageNumber > 0 ? Math.floor(pageNumber) : 1,
    };
  }, [searchParams]);

  const [products, setProducts] = useState<Product[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [categories, setCategories] = useState<Category[]>(FALLBACK_CATEGORIES);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [searchInput, setSearchInput] = useState(filters.q);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Keep the input in sync when the URL changes (navbar search, chips, back button).
  useEffect(() => {
    setSearchInput(filters.q);
  }, [filters.q]);

  // Load categories once.
  useEffect(() => {
    let active = true;
    api
      .get<Category[]>("/api/categories", { auth: "none" })
      .then(({ data }) => {
        if (active && Array.isArray(data) && data.length > 0) setCategories(data);
      })
      .catch(() => {
        /* keep fallback categories */
      });
    return () => {
      active = false;
    };
  }, []);

  const updateParams = useCallback(
    (patch: Record<string, string | null>, { resetPage = true }: { resetPage?: boolean } = {}) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(patch)) {
        if (value === null || value === "") next.delete(key);
        else next.set(key, value);
      }
      if (resetPage) next.delete("page");
      const qs = next.toString();
      router.replace(qs ? `/explore?${qs}` : "/explore", { scroll: false });
    },
    [router, searchParams],
  );

  // Debounced search-as-you-type → URL.
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === filters.q) return;
    const timer = setTimeout(() => {
      updateParams({ q: trimmed || null });
    }, 450);
    return () => clearTimeout(timer);
  }, [searchInput, filters.q, updateParams]);

  // Fetch products whenever the URL filters change.
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const path = withQuery("/api/products", {
      q: filters.q || undefined,
      category: filters.category || undefined,
      minPrice: filters.minPrice || undefined,
      maxPrice: filters.maxPrice || undefined,
      rating: filters.rating || undefined,
      fileType: filters.fileType || undefined,
      sort: filters.sort,
      page: filters.page,
      limit: 12,
    });
    api
      .get<Product[]>(path, { auth: "none" })
      .then(({ data, meta: responseMeta }) => {
        if (!active) return;
        setProducts(Array.isArray(data) ? data : []);
        setMeta(responseMeta ?? null);
      })
      .catch((err) => {
        if (!active) return;
        setProducts([]);
        setMeta(null);
        setError(getErrorMessage(err, "We could not load products right now."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filters.q, filters.category, filters.minPrice, filters.maxPrice, filters.rating, filters.fileType, filters.sort, filters.page, reloadKey]);

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    updateParams({ q: searchInput.trim() || null });
  };

  const clearAll = () => {
    setSearchInput("");
    router.replace("/explore", { scroll: false });
  };

  const clearFilters = () => {
    updateParams({ category: null, minPrice: null, maxPrice: null, rating: null, fileType: null });
  };

  const goToPage = (page: number) => {
    updateParams({ page: page > 1 ? String(page) : null }, { resetPage: false });
    if (typeof document !== "undefined") {
      document.getElementById("explore-results")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const activeCategory = categories.find((category) => category.slug === filters.category);

  const chips: { key: string; label: string; onRemove: () => void }[] = [];
  if (filters.q) chips.push({ key: "q", label: `“${filters.q}”`, onRemove: () => { setSearchInput(""); updateParams({ q: null }); } });
  if (filters.category) chips.push({ key: "category", label: activeCategory?.name || filters.category, onRemove: () => updateParams({ category: null }) });
  if (filters.minPrice || filters.maxPrice) {
    const label =
      filters.minPrice && filters.maxPrice
        ? `$${filters.minPrice} – $${filters.maxPrice}`
        : filters.minPrice
          ? `From $${filters.minPrice}`
          : `Up to $${filters.maxPrice}`;
    chips.push({ key: "price", label, onRemove: () => updateParams({ minPrice: null, maxPrice: null }) });
  }
  if (filters.rating) chips.push({ key: "rating", label: `${filters.rating}★ & up`, onRemove: () => updateParams({ rating: null }) });
  if (filters.fileType) chips.push({ key: "fileType", label: `.${filters.fileType.toUpperCase()}`, onRemove: () => updateParams({ fileType: null }) });

  const filterPanel = (
    <FiltersPanel
      filters={filters}
      categories={categories}
      onPatch={(patch) => updateParams(patch)}
      onClear={clearFilters}
    />
  );

  return (
    <>
      {/* Page heading */}
      <section className="border-b border-line bg-surface/60">
        <div className="container-page py-10 md:py-12">
          <PageHeader
            eyebrow="Catalog"
            title="Explore digital products"
            description="Search the full PixelMart catalog by keyword, category, price, rating or file type. Every listing here has passed admin review."
          />
        </div>
      </section>

      <div className="container-page py-8 md:py-10">
        <div className="grid gap-8 lg:grid-cols-[256px_minmax(0,1fr)]">
          {/* Desktop filters */}
          <aside className="hidden lg:block">
            <div className="card-base sticky top-[92px] max-h-[calc(100vh-116px)] overflow-y-auto p-5 thin-scrollbar">{filterPanel}</div>
          </aside>

          {/* Results */}
          <div id="explore-results" className="min-w-0 scroll-mt-24">
            {/* Toolbar */}
            <div className="card-base p-4">
              <div className="flex flex-col gap-3 md:flex-row md:items-center">
                <form onSubmit={handleSearchSubmit} role="search" className="relative min-w-0 flex-1">
                  <label htmlFor="explore-search" className="sr-only">
                    Search products
                  </label>
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
                  <Input
                    id="explore-search"
                    type="search"
                    value={searchInput}
                    onChange={(event) => setSearchInput(event.target.value)}
                    placeholder="Search products, tags, categories…"
                    maxLength={80}
                    autoComplete="off"
                    className="pl-10"
                  />
                </form>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    className="lg:hidden"
                    onClick={() => setMobileFiltersOpen((value) => !value)}
                    aria-expanded={mobileFiltersOpen}
                  >
                    <Filter className="h-4 w-4" aria-hidden="true" />
                    Filters
                    {chips.length > 0 ? (
                      <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full border border-ink bg-lime px-1 font-mono text-[10px] font-bold text-ink">
                        {chips.length}
                      </span>
                    ) : null}
                  </Button>
                  <label htmlFor="explore-sort" className="sr-only">
                    Sort products
                  </label>
                  <Select
                    id="explore-sort"
                    value={filters.sort}
                    onChange={(event) => updateParams({ sort: event.target.value === "newest" ? null : event.target.value })}
                    className="w-auto min-w-[170px]"
                  >
                    {SORT_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              {/* Mobile filter panel */}
              {mobileFiltersOpen ? (
                <div className="mt-4 rounded-xl border border-line bg-paper/60 p-4 lg:hidden">{filterPanel}</div>
              ) : null}
            </div>

            {/* Active chips + count */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-ink-muted" aria-live="polite">
                {loading ? (
                  "Searching the catalog…"
                ) : meta ? (
                  <>
                    <span className="font-mono font-semibold text-ink">{formatNumber(meta.total)}</span>{" "}
                    {meta.total === 1 ? "product" : "products"}
                    {filters.q ? (
                      <>
                        {" "}
                        for <span className="font-semibold text-ink">“{filters.q}”</span>
                      </>
                    ) : null}
                  </>
                ) : (
                  ""
                )}
              </p>
              {chips.length > 0 ? (
                <div className="flex flex-wrap items-center gap-2">
                  {chips.map((chip) => (
                    <button
                      key={chip.key}
                      type="button"
                      onClick={chip.onRemove}
                      className="inline-flex items-center gap-1.5 rounded-full border border-ink bg-lime px-2.5 py-1 text-xs font-semibold text-ink transition-colors hover:bg-surface"
                      aria-label={`Remove filter ${chip.label}`}
                    >
                      {chip.label}
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={clearAll}
                    className="text-xs font-semibold text-primary underline-offset-4 hover:underline"
                  >
                    Clear all
                  </button>
                </div>
              ) : null}
            </div>

            {/* Grid */}
            <div className="mt-5">
              {loading ? (
                <ProductGridSkeleton count={9} />
              ) : error ? (
                <div className="card-base flex flex-col items-center px-6 py-14 text-center">
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-danger/30 bg-danger/10 text-danger">
                    <TriangleAlert className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <h2 className="mt-4 font-display text-xl font-bold tracking-tight text-ink">We could not load the catalog</h2>
                  <p className="mt-1.5 max-w-md text-sm leading-relaxed text-ink-muted">{error}</p>
                  <Button variant="primary" className="mt-5" onClick={() => setReloadKey((value) => value + 1)}>
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    Try again
                  </Button>
                </div>
              ) : products.length === 0 ? (
                <EmptyState
                  icon={Search}
                  title="No products match those filters"
                  description={
                    filters.q
                      ? `We could not find anything for “${filters.q}” with the current filters. Try a broader keyword, remove a filter — or let Pixel AI interpret your brief.`
                      : "Nothing matches the selected filters yet. Try widening the price range or clearing a filter — or let Pixel AI suggest something close."
                  }
                  action={
                    <>
                      {chips.length > 0 ? (
                        <Button variant="primary" onClick={clearAll}>
                          Clear all filters
                        </Button>
                      ) : null}
                      <Link href="/#pixel-ai" className={buttonVariants({ variant: "secondary" })}>
                        <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
                        Ask Pixel AI
                      </Link>
                    </>
                  }
                />
              ) : (
                <>
                  <ProductGrid products={products} columns={4} />
                  <Pagination meta={meta} onPageChange={goToPage} className="mt-8" />
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function ExploreSkeleton() {
  return (
    <div className="container-page py-10" aria-busy="true">
      <div className="h-8 w-64 animate-pulse rounded-[10px] bg-ink/[0.08]" />
      <div className="mt-3 h-4 w-96 max-w-full animate-pulse rounded-[10px] bg-ink/[0.08]" />
      <div className="mt-8 grid gap-8 lg:grid-cols-[256px_minmax(0,1fr)]">
        <div className="hidden h-[420px] animate-pulse rounded-[14px] bg-ink/[0.08] lg:block" />
        <ProductGridSkeleton count={9} />
      </div>
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<ExploreSkeleton />}>
      <ExploreContent />
    </Suspense>
  );
}
