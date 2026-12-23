import Link from "next/link";
import { ArrowRight, Compass, Home, Search, Sparkles } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Designed 404. Rendered at the root so it also covers unmatched routes. */
export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <Navbar />
      <main id="main-content" className="relative flex-1 overflow-hidden">
        <div className="pixel-grid pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-lime/50 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-primary/20 blur-3xl" aria-hidden="true" />
        <div className="container-page relative py-16 md:py-24">
          <div className="mx-auto grid max-w-5xl items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
            <div>
              <p className="eyebrow flex items-center gap-2 text-primary">
                <span className="inline-flex gap-0.5" aria-hidden="true">
                  <span className="h-2 w-2 bg-primary" />
                  <span className="h-2 w-2 bg-lime" />
                </span>
                Error 404 — Page not found
              </p>
              <h1 className="display-1 mt-4 text-ink">
                Lost a <span className="text-primary">pixel</span>?
              </h1>
              <p className="mt-5 max-w-[52ch] text-base leading-relaxed text-ink-muted sm:text-lg">
                The page you&apos;re looking for moved, was retired, or never existed. The good news: the marketplace is
                still right where you left it — thousands of lines of launch-ready templates, UI kits, code and design
                assets are one click away.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/explore" className={buttonVariants({ variant: "primary", size: "lg" })}>
                  <Compass className="h-4 w-4" aria-hidden="true" />
                  Explore products
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link href="/" className={buttonVariants({ variant: "secondary", size: "lg" })}>
                  <Home className="h-4 w-4" aria-hidden="true" />
                  Back to home
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-ink-muted">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                  Popular destinations
                </span>
                <Link href="/explore?sort=best_selling" className="font-medium text-ink underline-offset-4 hover:text-primary hover:underline">
                  Best sellers
                </Link>
                <Link href="/become-a-seller" className="font-medium text-ink underline-offset-4 hover:text-primary hover:underline">
                  Become a seller
                </Link>
                <Link href="/contact" className="font-medium text-ink underline-offset-4 hover:text-primary hover:underline">
                  Contact support
                </Link>
              </div>
            </div>

            {/* Pixel illustration */}
            <div className="card-base relative overflow-hidden p-6 shadow-hard sm:p-8" aria-hidden="true">
              <div className="flex items-center justify-between">
                <span className="inline-flex gap-1">
                  <span className="h-2.5 w-2.5 rounded-full border border-ink bg-danger" />
                  <span className="h-2.5 w-2.5 rounded-full border border-ink bg-butter" />
                  <span className="h-2.5 w-2.5 rounded-full border border-ink bg-mint" />
                </span>
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                  pixelmart://404
                </span>
              </div>

              <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
                {Array.from({ length: 9 }).map((_, index) => {
                  const tones = ["bg-ink", "bg-primary", "bg-lime", "bg-sky", "bg-blush", "bg-butter", "bg-lilac", "bg-mint", "bg-peach"];
                  const isMissing = index === 4;
                  return (
                    <div
                      key={index}
                      className={cn(
                        "relative flex aspect-square items-center justify-center rounded-[10px] border border-ink",
                        isMissing ? "border-dashed bg-paper" : tones[index],
                        !isMissing && "shadow-hard-sm",
                      )}
                    >
                      {isMissing ? (
                        <Search className="h-7 w-7 text-ink-muted sm:h-9 sm:w-9" />
                      ) : (
                        <span
                          className={cn(
                            "h-2.5 w-2.5 rounded-[2px]",
                            index % 2 === 0 ? "bg-paper/70" : "bg-ink/25",
                          )}
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 rounded-xl border border-ink bg-ink p-4 text-paper">
                <p className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-lime">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Can&apos;t find what you need?
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-paper/70">
                  Describe your project to Pixel AI on the home page and get matched with real products from the
                  catalog.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
