"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { GitCompareArrows, X } from "lucide-react";
import { useCompareStore, MAX_COMPARE } from "@/lib/compare-store";
import { useSession } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

const HIDDEN_PREFIXES = ["/dashboard", "/checkout", "/payment", "/login", "/register", "/account-blocked"];

/** Floating tray that appears while products are selected for comparison (max 3). */
export function CompareBar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const items = useCompareStore((state) => state.items);
  const hydrated = useCompareStore((state) => state.hydrated);
  const removeItem = useCompareStore((state) => state.removeItem);
  const clear = useCompareStore((state) => state.clear);

  const hidden = HIDDEN_PREFIXES.some((prefix) => pathname.startsWith(prefix));
  const visible = hydrated && items.length > 0 && !hidden;
  const role = (session?.user as { role?: string } | undefined)?.role;
  const compareHref = !session?.user
    ? "/login?redirect=/dashboard/buyer/compare"
    : role === "buyer"
      ? "/dashboard/buyer/compare"
      : "/dashboard/buyer/compare";

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="pointer-events-none fixed inset-x-3 bottom-3 z-[60] flex justify-center sm:bottom-5"
        >
          <div
            role="region"
            aria-label="Product comparison tray"
            className="pointer-events-auto flex w-full max-w-2xl items-center gap-3 rounded-2xl border border-ink bg-ink px-3 py-2.5 text-paper shadow-hard-lg sm:gap-4 sm:px-4"
          >
            <div className="flex items-center gap-1.5" aria-hidden="true">
              {items.map((item) => (
                <span key={item.productId} className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.thumbnail}
                    alt=""
                    className="h-10 w-10 rounded-lg border border-paper/20 object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removeItem(item.productId)}
                    aria-label={`Remove ${item.name} from comparison`}
                    className="absolute -right-1.5 -top-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full border border-ink bg-paper text-ink transition-colors hover:bg-lime"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-lime">Compare</p>
              <p className="truncate text-sm font-medium">
                {items.length} of {MAX_COMPARE} selected
              </p>
            </div>
            <button
              type="button"
              onClick={clear}
              className="hidden rounded-lg px-2.5 py-1.5 text-sm font-medium text-paper/70 transition-colors hover:text-paper sm:inline-flex"
            >
              Clear
            </button>
            <Link href={compareHref} className={cn(buttonVariants({ variant: "lime", size: "sm" }), "shrink-0")}>
              <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
              Compare
            </Link>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

export default CompareBar;
