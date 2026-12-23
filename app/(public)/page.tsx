"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, RefreshCw, TriangleAlert } from "lucide-react";
import type { Category, HomePayload } from "@/lib/types";
import { api } from "@/lib/api";
import { FALLBACK_CATEGORIES } from "@/lib/constants";
import { getErrorMessage } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import { ProductGrid } from "@/components/products/product-grid";
import { ProductSection } from "@/components/products/product-section";
import { ProductGridSkeleton, Skeleton } from "@/components/ui/skeleton";
import { Hero } from "@/components/home/hero";
import { CategoryStrip } from "@/components/home/category-strip";
import { AiFinder } from "@/components/home/ai-finder";
import { CreatorsStrip } from "@/components/home/creators-strip";
import { WhyChoose } from "@/components/home/why-choose";
import { HowItWorks } from "@/components/home/how-it-works";
import { ReviewsStrip } from "@/components/home/reviews-strip";
import { SellerCta } from "@/components/home/seller-cta";

function HomeSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading the marketplace">
      <section className="border-b border-line">
        <div className="container-page grid gap-12 py-14 md:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
          <div>
            <Skeleton className="h-7 w-56 rounded-full" />
            <Skeleton className="mt-6 h-14 w-full max-w-lg" />
            <Skeleton className="mt-3 h-14 w-4/5 max-w-md" />
            <Skeleton className="mt-6 h-5 w-full max-w-xl" />
            <Skeleton className="mt-2 h-5 w-3/4 max-w-md" />
            <Skeleton className="mt-8 h-14 w-full max-w-xl rounded-[14px]" />
            <div className="mt-8 flex gap-3">
              <Skeleton className="h-12 w-44 rounded-[10px]" />
              <Skeleton className="h-12 w-36 rounded-[10px]" />
            </div>
          </div>
          <Skeleton className="mx-auto aspect-[5/4.5] w-full max-w-[480px] rounded-2xl" />
        </div>
      </section>
      <section className="container-page py-16">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="mt-3 h-10 w-80" />
        <ProductGridSkeleton count={8} />
      </section>
    </div>
  );
}

export default function HomePage() {
  const [home, setHome] = useState<HomePayload | null>(null);
  const [categories, setCategories] = useState<Category[]>(FALLBACK_CATEGORIES);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [homeRes, categoriesRes] = await Promise.allSettled([
        api.get<HomePayload>("/api/home", { auth: "none" }),
        api.get<Category[]>("/api/categories", { auth: "none" }),
      ]);

      if (homeRes.status === "fulfilled") {
        setHome(homeRes.value.data);
      } else {
        throw homeRes.reason;
      }
      if (categoriesRes.status === "fulfilled" && Array.isArray(categoriesRes.value.data) && categoriesRes.value.data.length > 0) {
        setCategories(categoriesRes.value.data);
      }
    } catch (err) {
      setError(getErrorMessage(err, "We could not load the marketplace right now."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && !home) return <HomeSkeleton />;

  if (error && !home) {
    return (
      <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-danger/30 bg-danger/10 text-danger">
          <TriangleAlert className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="display-3 mt-5 text-ink">The marketplace is taking a breather</h1>
        <p className="mt-2 max-w-md text-[15px] leading-relaxed text-ink-muted">{error}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button variant="primary" onClick={() => void load()} loading={loading}>
            {!loading ? <RefreshCw className="h-4 w-4" aria-hidden="true" /> : null}
            Try again
          </Button>
          <Link href="/explore" className={buttonVariants({ variant: "secondary" })}>
            Open Explore
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    );
  }

  if (!home) return null;

  return (
    <>
      <Hero featured={home.featured} stats={home.stats} />
      <CategoryStrip categories={categories} />

      <section className="border-y border-line bg-surface/60">
        <div className="container-page py-16 md:py-20">
          <ProductSection
            eyebrow="Featured"
            title="Hand-picked by the review desk."
            description="The highest-rated listings on PixelMart right now — approved, complete and ready to download."
            href="/explore?sort=top_rated"
            linkLabel="See top-rated"
          >
            <ProductGrid products={home.featured} />
          </ProductSection>
        </div>
      </section>

      <div className="container-page py-16 md:py-20">
        <ProductSection
          eyebrow="Trending now"
          title="What creators are buying this month."
          description="Ranked by verified sales across the marketplace."
          href="/explore?sort=best_selling"
          linkLabel="See best sellers"
        >
          <ProductGrid products={home.trending} columns={4} />
        </ProductSection>
      </div>

      <AiFinder />

      <CreatorsStrip creators={home.creators} />
      <WhyChoose />

      <div className="container-page py-16 md:py-20">
        <ProductSection
          eyebrow="Recently added"
          title="Fresh off the review queue."
          description="Newly approved listings from PixelMart creators."
          href="/explore?sort=newest"
          linkLabel="Browse newest"
        >
          <ProductGrid products={home.recentlyAdded} columns={4} />
        </ProductSection>
      </div>

      <div className="border-y border-line bg-surface/60">
        <HowItWorks />
      </div>

      <ReviewsStrip reviews={home.reviews} />
      <SellerCta />
    </>
  );
}
