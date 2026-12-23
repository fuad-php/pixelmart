"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, ArrowUpRight, BadgeCheck, Download, Sparkles, Star } from "lucide-react";
import type { Product } from "@/lib/types";
import { formatBytes, formatCompact, formatNumber, formatUsd } from "@/lib/format";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { SearchBar } from "./search-bar";

export interface HeroProps {
  featured: Product[];
  stats: { approvedProducts: number; creators: number };
}

/** Small mono label used on the collage tiles. */
function TileLabel({ children, tone = "ink" }: { children: React.ReactNode; tone?: "ink" | "paper" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider",
        tone === "ink" ? "border-ink bg-ink text-paper" : "border-paper bg-paper text-ink",
      )}
    >
      {children}
    </span>
  );
}

export function Hero({ featured, stats }: HeroProps) {
  const reduceMotion = useReducedMotion();
  const collage = featured.slice(0, 2);
  const featuredPrice = featured[0]?.effectivePrice ?? 4900;

  const enter = (delay: number) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.5, ease: "easeOut" as const, delay },
        };

  return (
    <section className="relative overflow-hidden border-b border-line">
      <div className="pixel-grid pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-lime/50 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -left-20 bottom-0 h-64 w-64 rounded-full bg-primary/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="container-page relative grid items-center gap-12 py-14 md:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:py-24">
        {/* Copy + search */}
        <div>
          <motion.div {...enter(0)} className="inline-flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-ink bg-surface px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink shadow-hard-sm">
              <span className="inline-flex gap-0.5" aria-hidden="true">
                <span className="h-2 w-2 bg-primary" />
                <span className="h-2 w-2 bg-lime" />
              </span>
              Spec sheet No. 001
            </span>
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
              Digital product marketplace
            </span>
          </motion.div>

          <motion.h1 {...enter(0.06)} className="display-1 mt-6 text-ink">
            Digital products,
            <br />
            <span className="relative inline-block">
              spec&apos;d
              <span
                className="absolute inset-x-0 bottom-[0.08em] -z-10 h-[0.34em] -rotate-1 bg-lime"
                aria-hidden="true"
              />
            </span>{" "}
            to ship.
          </motion.h1>

          <motion.p {...enter(0.12)} className="mt-6 max-w-[54ch] text-base leading-relaxed text-ink-muted md:text-lg">
            Launch-ready website templates, UI kits, source code, graphics and e-books from independent creators.
            Secure Stripe checkout, instant downloads and an AI finder that speaks your brief.
          </motion.p>

          <motion.div {...enter(0.18)} className="mt-8 max-w-xl">
            <SearchBar />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">Try</span>
              {["Figma dashboard", "Next.js starter", "E-book"].map((term) => (
                <Link
                  key={term}
                  href={`/explore?q=${encodeURIComponent(term)}`}
                  className="rounded-full border border-ink/15 bg-surface px-2.5 py-1 text-xs font-medium text-ink transition-colors hover:border-ink hover:bg-lime"
                >
                  {term}
                </Link>
              ))}
            </div>
          </motion.div>

          <motion.div {...enter(0.24)} className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/explore" className={buttonVariants({ variant: "primary", size: "lg" })}>
              Explore products
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/become-a-seller" className={buttonVariants({ variant: "secondary", size: "lg" })}>
              Start selling
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </motion.div>

          <motion.dl {...enter(0.3)} className="mt-9 grid max-w-lg grid-cols-3 gap-4 border-t border-ink/10 pt-6">
            <div>
              <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">Products</dt>
              <dd className="mt-1 font-display text-2xl font-bold tracking-tight text-ink">
                {formatNumber(stats.approvedProducts || 0)}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">Creators</dt>
              <dd className="mt-1 font-display text-2xl font-bold tracking-tight text-ink">
                {formatNumber(stats.creators || 0)}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">Payout to sellers</dt>
              <dd className="mt-1 font-display text-2xl font-bold tracking-tight text-ink">90%</dd>
            </div>
          </motion.dl>
        </div>

        {/* Asset collage */}
        <motion.div
          initial={reduceMotion ? undefined : { opacity: 0, y: 24 }}
          animate={reduceMotion ? undefined : { opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut", delay: 0.15 }}
          className="relative mx-auto w-full max-w-[520px]"
          aria-label="Preview of products available on PixelMart"
        >
          <div className="relative aspect-[5/5.1] w-full sm:aspect-[5/4.5]">
            {/* Tile 1 — real featured thumbnail */}
            <motion.div
              {...(reduceMotion ? {} : { animate: { y: [0, -6, 0] }, transition: { duration: 6, repeat: Infinity, ease: "easeInOut" } })}
              className="absolute left-0 top-0 z-20 w-[58%] -rotate-2"
            >
              <div className="overflow-hidden rounded-2xl border border-ink bg-surface shadow-hard-lg">
                <div className="relative aspect-[4/3] bg-paper">
                  {collage[0]?.thumbnail?.url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={collage[0].thumbnail.url} alt={collage[0].name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-sky font-mono text-xs uppercase tracking-widest text-ink">
                      Featured asset
                    </div>
                  )}
                  <span className="absolute left-2.5 top-2.5">
                    <TileLabel>.{collage[0]?.fileType || "zip"} · {formatBytes(collage[0]?.fileSize || 0)}</TileLabel>
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-ink/10 px-3 py-2.5">
                  <p className="truncate text-[13px] font-semibold text-ink">{collage[0]?.name || "Launch-ready template"}</p>
                  <span className="shrink-0 font-mono text-xs font-bold text-ink">{formatUsd(collage[0]?.effectivePrice ?? featuredPrice)}</span>
                </div>
              </div>
            </motion.div>

            {/* Tile 2 — real featured thumbnail */}
            <motion.div
              {...(reduceMotion ? {} : { animate: { y: [0, 7, 0] }, transition: { duration: 7, repeat: Infinity, ease: "easeInOut", delay: 0.6 } })}
              className="absolute bottom-0 right-0 z-10 w-[54%] rotate-2"
            >
              <div className="overflow-hidden rounded-2xl border border-ink bg-surface shadow-hard-lg">
                <div className="relative aspect-[4/3] bg-paper">
                  {collage[1]?.thumbnail?.url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={collage[1].thumbnail.url} alt={collage[1].name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-lilac font-mono text-xs uppercase tracking-widest text-ink">
                      UI kit preview
                    </div>
                  )}
                  <span className="absolute right-2.5 top-2.5">
                    <TileLabel>.{collage[1]?.fileType || "fig"}</TileLabel>
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-ink/10 px-3 py-2.5">
                  <p className="truncate text-[13px] font-semibold text-ink">{collage[1]?.name || "Design system kit"}</p>
                  <span className="shrink-0 font-mono text-xs font-bold text-ink">{formatUsd(collage[1]?.effectivePrice ?? 3900)}</span>
                </div>
              </div>
            </motion.div>

            {/* Tile 3 — lime stat tile */}
            <div className="absolute right-[2%] top-[3%] z-30 w-[38%] rotate-3 rounded-2xl border border-ink bg-lime p-3.5 shadow-hard">
              <Sparkles className="h-5 w-5 text-ink" aria-hidden="true" />
              <p className="mt-2 font-display text-[26px] font-bold leading-none tracking-tight text-ink">AI</p>
              <p className="mt-1 text-xs font-medium leading-snug text-ink/80">Finder matches your brief to real assets</p>
            </div>

            {/* Tile 4 — verified creator chip */}
            <div className="absolute bottom-[6%] left-[2%] z-30 -rotate-3 rounded-2xl border border-ink bg-surface px-3.5 py-3 shadow-hard">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-ink/15 bg-sky">
                  <BadgeCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">Verified creators</p>
                  <p className="flex items-center gap-1 text-xs font-semibold text-ink">
                    <Star className="h-3 w-3 fill-warning text-warning" aria-hidden="true" />
                    Reviewed stores
                  </p>
                </div>
              </div>
            </div>

            {/* Tile 5 — instant download tile */}
            <div className="absolute left-[30%] top-[46%] z-40 rotate-[-1deg] rounded-xl border border-ink bg-primary px-3 py-2.5 text-white shadow-hard">
              <p className="flex items-center gap-2 text-xs font-semibold">
                <Download className="h-4 w-4" aria-hidden="true" />
                Instant download
              </p>
              <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-white/75">Signed link · 5 min</p>
            </div>

            {/* Designed backdrop tile */}
            <div className="absolute left-[18%] top-[22%] z-0 h-[52%] w-[52%] rotate-6 rounded-2xl border border-ink/20 bg-butter" aria-hidden="true">
              <span className="absolute left-3 top-3 inline-flex gap-1">
                <span className="h-2 w-2 bg-ink" />
                <span className="h-2 w-2 bg-primary" />
                <span className="h-2 w-2 bg-lime" />
              </span>
              <span className="absolute bottom-3 right-3 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-ink/50">
                {formatCompact(stats.approvedProducts || 0)} assets
              </span>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

export default Hero;
