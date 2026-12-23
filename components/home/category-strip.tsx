import Link from "next/link";
import {
  ArrowUpRight,
  AudioLines,
  BookOpen,
  Brush,
  Code2,
  Component,
  LayoutTemplate,
  Palette,
  Presentation,
  type LucideIcon,
} from "lucide-react";
import type { Category } from "@/lib/types";
import { tintClasses } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Reveal } from "@/components/shared/reveal";
import { SectionHeading } from "@/components/products/product-section";

const ICONS: Record<string, LucideIcon> = {
  "website-templates": LayoutTemplate,
  "ui-kits": Component,
  "source-code": Code2,
  graphics: Palette,
  illustrations: Brush,
  ebooks: BookOpen,
  "presentation-templates": Presentation,
  "audio-video": AudioLines,
};

const FALLBACK_TINT: Record<string, string> = {
  "website-templates": "sky",
  "ui-kits": "lilac",
  "source-code": "mint",
  graphics: "butter",
  illustrations: "blush",
  ebooks: "peach",
  "presentation-templates": "mint",
  "audio-video": "lilac",
};

/** Category tiles linking into `/explore?category=<slug>`. */
export function CategoryStrip({ categories }: { categories: Category[] }) {
  const visible = categories.filter((category) => category.active !== false).slice(0, 8);

  return (
    <section className="container-page py-16 md:py-20" aria-labelledby="home-categories">
      <Reveal>
        <SectionHeading
          eyebrow="Browse by category"
          title="Pick your lane."
          description="Eight curated shelves — every product reviewed by a human before it goes live."
          href="/explore"
          linkLabel="Browse everything"
        />
      </Reveal>
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {visible.map((category, index) => {
          const Icon = ICONS[category.slug] || LayoutTemplate;
          const tint = tintClasses[category.tint || FALLBACK_TINT[category.slug] || "mint"] || tintClasses.mint;
          return (
            <Reveal key={category.slug} delay={index * 0.04}>
              <Link
                href={`/explore?category=${category.slug}`}
                className={cn(
                  "group relative flex h-full min-h-[168px] flex-col overflow-hidden rounded-[14px] border border-ink/15 p-5 transition-all duration-200 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:border-ink hover:shadow-hard",
                  tint,
                )}
              >
                <span className="absolute right-4 top-4 inline-flex gap-0.5" aria-hidden="true">
                  <span className="h-1.5 w-1.5 bg-ink/40" />
                  <span className="h-1.5 w-1.5 bg-ink/20" />
                </span>
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-ink/15 bg-surface/80 text-ink">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display text-[19px] font-bold leading-tight tracking-tight text-ink">{category.name}</h3>
                <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-ink/70">{category.description}</p>
                <span className="mt-auto inline-flex items-center gap-1.5 pt-4 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink">
                  Explore
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                </span>
              </Link>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}

export default CategoryStrip;
