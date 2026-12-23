"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Bot, RotateCcw, Sparkles, Wand2 } from "lucide-react";
import type { AiResult } from "@/lib/types";
import { api } from "@/lib/api";
import { AI_SUGGESTIONS } from "@/lib/constants";
import { categoryTint, formatUsd } from "@/lib/format";
import { cn, getErrorMessage } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

type Status = "idle" | "loading" | "done" | "error";

/**
 * Pixel AI Finder — sends a plain-language brief to `POST /api/ai/recommend`.
 * The Gemini call happens on the Express server; when it is unavailable the API
 * answers with a deterministic keyword fallback and a `notice`.
 */
export function AiFinder() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [result, setResult] = useState<AiResult | null>(null);
  const [error, setError] = useState("");
  const [lastQuery, setLastQuery] = useState("");

  const run = async (raw: string) => {
    const trimmed = raw.trim();
    if (trimmed.length < 3) {
      setError("Tell Pixel AI a little more — at least 3 characters.");
      setStatus("error");
      return;
    }
    setStatus("loading");
    setError("");
    setLastQuery(trimmed);
    try {
      const { data } = await api.post<AiResult>("/api/ai/recommend", { query: trimmed }, { auth: "none" });
      setResult(data);
      setStatus("done");
    } catch (err) {
      setResult(null);
      setError(getErrorMessage(err, "Pixel AI could not answer right now. Please try again."));
      setStatus("error");
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void run(query);
  };

  const reset = () => {
    setQuery("");
    setResult(null);
    setError("");
    setStatus("idle");
  };

  return (
    <section id="pixel-ai" className="scroll-mt-24 border-y border-line bg-surface">
      <div className="container-page py-16 md:py-20">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12">
          {/* Intro */}
          <div>
            <p className="eyebrow inline-flex items-center gap-2 text-primary">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Pixel AI Finder
            </p>
            <h2 className="display-2 mt-3 text-ink">
              Describe the brief.
              <br />
              Get the matching assets.
            </h2>
            <p className="mt-4 max-w-[52ch] text-base leading-relaxed text-ink-muted">
              Skip the filter maze. Tell Pixel AI what you are building, your budget or the vibe you are after — it reads
              the live catalog and recommends up to six products with a reason for each pick.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-ink-muted">
              {[
                "Powered by Google Gemini on the Express server — no API key in the browser.",
                "Every suggestion is a real, approved product you can buy in one click.",
                "If the AI service is unavailable, a keyword fallback still finds matches.",
              ].map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <span className="mt-1.5 inline-flex gap-0.5" aria-hidden="true">
                    <span className="h-1.5 w-1.5 bg-primary" />
                    <span className="h-1.5 w-1.5 bg-lime" />
                  </span>
                  <span className="leading-relaxed">{line}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Console */}
          <div className="rounded-2xl border border-ink bg-ink p-4 text-paper shadow-hard-lg sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-lime/40 bg-lime text-ink">
                  <Bot className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-display text-base font-bold leading-tight tracking-tight">Pixel AI console</p>
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-paper/50">Gemini · server-side</p>
                </div>
              </div>
              {status === "done" || status === "error" ? (
                <button
                  type="button"
                  onClick={reset}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-paper/20 px-2.5 py-1.5 text-xs font-medium text-paper/70 transition-colors hover:border-lime hover:text-lime"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset
                </button>
              ) : null}
            </div>

            <form onSubmit={handleSubmit} className="mt-5">
              <label htmlFor="ai-query" className="sr-only">
                Describe what you are looking for
              </label>
              <Textarea
                id="ai-query"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                rows={3}
                maxLength={300}
                placeholder="e.g. I need a dark analytics dashboard UI kit under $40 for a fintech pitch…"
                className="min-h-[104px] border-paper/25 bg-paper/[0.06] text-paper placeholder:text-paper/40 focus:border-lime focus:ring-lime/25"
              />
              <div className="mt-2 flex items-center justify-between gap-3">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-paper/40">{query.length}/300</span>
                <Button type="submit" variant="lime" size="md" loading={status === "loading"}>
                  {status !== "loading" ? <Wand2 className="h-4 w-4" aria-hidden="true" /> : null}
                  Find products
                </Button>
              </div>
            </form>

            <div className="mt-4 flex flex-wrap gap-2">
              {AI_SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => {
                    setQuery(suggestion);
                    void run(suggestion);
                  }}
                  disabled={status === "loading"}
                  className="rounded-full border border-paper/20 bg-paper/[0.04] px-3 py-1.5 text-xs text-paper/75 transition-colors hover:border-lime hover:text-lime disabled:opacity-50"
                >
                  {suggestion}
                </button>
              ))}
            </div>

            {/* Results */}
            <div className="mt-6" aria-live="polite">
              <AnimatePresence mode="wait">
                {status === "loading" ? (
                  <motion.div
                    key="loading"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="space-y-3"
                  >
                    <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-lime">
                      <span className="flex gap-1" aria-hidden="true">
                        <span className="h-2 w-2 animate-pixel-pulse bg-lime" />
                        <span className="h-2 w-2 animate-pixel-pulse bg-lime [animation-delay:150ms]" />
                        <span className="h-2 w-2 animate-pixel-pulse bg-lime [animation-delay:300ms]" />
                      </span>
                      Reading the catalog…
                    </div>
                    {[0, 1].map((index) => (
                      <div key={index} className="flex items-center gap-3 rounded-xl border border-paper/15 bg-paper/[0.04] p-3">
                        <Skeleton className="h-16 w-20 shrink-0 rounded-lg bg-paper/15" />
                        <div className="flex-1 space-y-2">
                          <Skeleton className="h-4 w-2/3 bg-paper/15" />
                          <Skeleton className="h-3 w-full bg-paper/10" />
                          <Skeleton className="h-3 w-1/3 bg-paper/10" />
                        </div>
                      </div>
                    ))}
                  </motion.div>
                ) : null}

                {status === "error" ? (
                  <motion.div
                    key="error"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    role="alert"
                    className="rounded-xl border border-danger/60 bg-danger/15 p-4"
                  >
                    <p className="text-sm font-semibold text-paper">Pixel AI hit a snag</p>
                    <p className="mt-1 text-sm leading-relaxed text-paper/75">{error}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {lastQuery ? (
                        <Button variant="lime" size="sm" onClick={() => void run(lastQuery)}>
                          Try again
                        </Button>
                      ) : null}
                      <Link
                        href={lastQuery ? `/explore?q=${encodeURIComponent(lastQuery)}` : "/explore"}
                        className={cn(buttonVariants({ variant: "outline", size: "sm" }), "border-paper/30 text-paper hover:border-lime hover:bg-transparent hover:text-lime")}
                      >
                        Search manually
                      </Link>
                    </div>
                  </motion.div>
                ) : null}

                {status === "done" && result ? (
                  <motion.div
                    key="done"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-lime">
                        {result.recommendations.length > 0
                          ? `${result.recommendations.length} match${result.recommendations.length === 1 ? "" : "es"} for “${lastQuery.slice(0, 48)}${lastQuery.length > 48 ? "…" : ""}”`
                          : "No matches found"}
                      </p>
                      <span
                        className={cn(
                          "rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider",
                          result.source === "gemini"
                            ? "border-lime/50 bg-lime/15 text-lime"
                            : "border-paper/25 bg-paper/10 text-paper/70",
                        )}
                      >
                        {result.source === "gemini" ? "Gemini picks" : result.source === "fallback" ? "Smart fallback" : "No match"}
                      </span>
                    </div>

                    {result.notice ? (
                      <p className="rounded-lg border border-paper/15 bg-paper/[0.05] px-3 py-2 text-xs leading-relaxed text-paper/65">
                        {result.notice}
                      </p>
                    ) : null}

                    {result.recommendations.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-paper/25 p-5 text-center">
                        <p className="text-sm text-paper/75">
                          Nothing in the catalog matches that brief yet. Try a broader description or browse everything.
                        </p>
                        <Link href="/explore" className={cn(buttonVariants({ variant: "lime", size: "sm" }), "mt-4")}>
                          Browse all products
                        </Link>
                      </div>
                    ) : (
                      <ul className="space-y-3">
                        {result.recommendations.map(({ product, reason }, index) => (
                          <motion.li
                            key={product.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.06, duration: 0.3 }}
                          >
                            <Link
                              href={`/products/${product.slug}`}
                              className="group flex items-center gap-3 rounded-xl border border-paper/15 bg-paper/[0.05] p-3 transition-colors hover:border-lime hover:bg-paper/[0.09]"
                            >
                              <span className="relative h-[68px] w-[88px] shrink-0 overflow-hidden rounded-lg border border-paper/15 bg-paper/10">
                                {product.thumbnail?.url ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img src={product.thumbnail.url} alt="" className="h-full w-full object-cover" />
                                ) : null}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="flex flex-wrap items-center gap-2">
                                  <span
                                    className={cn(
                                      "rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider",
                                      categoryTint(product.categorySlug),
                                    )}
                                  >
                                    {product.categoryName}
                                  </span>
                                  <span className="font-mono text-xs font-bold text-lime">{formatUsd(product.effectivePrice)}</span>
                                </span>
                                <span className="mt-1 block truncate font-display text-[15px] font-bold tracking-tight text-paper group-hover:text-lime">
                                  {product.name}
                                </span>
                                <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-paper/65">{reason}</span>
                              </span>
                              <ArrowUpRight className="h-4 w-4 shrink-0 text-paper/40 transition-colors group-hover:text-lime" aria-hidden="true" />
                            </Link>
                          </motion.li>
                        ))}
                      </ul>
                    )}
                  </motion.div>
                ) : null}

                {status === "idle" ? (
                  <motion.p
                    key="idle"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="rounded-xl border border-dashed border-paper/20 px-4 py-5 text-center text-sm text-paper/50"
                  >
                    Your recommendations will appear here. Pick a suggestion above or write your own brief.
                  </motion.p>
                ) : null}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default AiFinder;
