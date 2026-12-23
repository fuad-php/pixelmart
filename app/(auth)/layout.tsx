import type { ReactNode } from "react";
import Link from "next/link";
import { BadgeCheck, Download, ShieldCheck, Sparkles } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { SITE } from "@/lib/constants";

const HIGHLIGHTS = [
  { icon: ShieldCheck, title: "Stripe-secured checkout", body: "Card details never touch PixelMart." },
  { icon: Download, title: "Instant private downloads", body: "Signed links unlock the moment payment clears." },
  { icon: Sparkles, title: "Pixel AI Finder", body: "Describe a brief, get matching assets." },
  { icon: BadgeCheck, title: "Verified creators", body: "Reviewed stores, verified-buyer reviews." },
];

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen bg-paper lg:grid-cols-[1.02fr_0.98fr]">
      {/* Form column */}
      <div className="relative flex flex-col px-5 py-7 sm:px-10 lg:px-14">
        <div className="flex items-center justify-between gap-4">
          <Logo />
          <Link
            href="/"
            className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-ink-muted underline-offset-4 transition-colors hover:text-ink hover:underline"
          >
            ← Back to marketplace
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center py-8 sm:py-10">
          <div className="w-full max-w-[460px]">{children}</div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
          <p>© {new Date().getFullYear()} {SITE.name}. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="underline-offset-4 hover:text-ink hover:underline">
              Privacy
            </Link>
            <Link href="/terms" className="underline-offset-4 hover:text-ink hover:underline">
              Terms
            </Link>
          </div>
        </div>
      </div>

      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-ink text-paper lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-14">
        <div className="pixel-grid-dark pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-24 top-16 h-72 w-72 rounded-full bg-lime/25 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -left-20 bottom-10 h-64 w-64 rounded-full bg-primary/40 blur-3xl" aria-hidden="true" />

        <div className="relative flex items-center justify-between">
          <p className="eyebrow inline-flex items-center gap-2 text-lime">
            <span className="inline-flex gap-0.5" aria-hidden="true">
              <span className="h-2 w-2 bg-lime" />
              <span className="h-2 w-2 bg-primary" />
            </span>
            Spec sheet No. 001
          </p>
          <span className="inline-flex gap-1" aria-hidden="true">
            <span className="h-2.5 w-2.5 bg-primary" />
            <span className="h-2.5 w-2.5 bg-lime" />
            <span className="h-2.5 w-2.5 bg-paper/30" />
          </span>
        </div>

        <div className="relative my-10">
          <h2 className="font-display text-[clamp(2.4rem,4vw,3.6rem)] font-bold leading-[1.02] tracking-[-0.035em] text-paper">
            Buy once.
            <br />
            Download instantly.
            <br />
            <span className="text-lime">Build tonight.</span>
          </h2>
          <p className="mt-5 max-w-[46ch] text-base leading-relaxed text-paper/65">
            Join buyers and independent creators trading launch-ready templates, UI kits, source code, graphics and guides
            on PixelMart.
          </p>

          <ul className="mt-9 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <li
                  key={item.title}
                  className="rounded-xl border border-paper/15 bg-paper/[0.05] p-4 transition-colors hover:border-lime/50"
                >
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-lime/40 bg-lime text-ink">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <p className="mt-3 text-sm font-semibold text-paper">{item.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-paper/55">{item.body}</p>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="relative flex items-center justify-between gap-4 border-t border-paper/15 pt-6">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-paper/45">Templates · Kits · Code · Assets</p>
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2 w-2 bg-primary" />
            <span className="h-2 w-2 bg-lime" />
            <span className="h-2 w-2 bg-paper/40" />
          </div>
        </div>
      </aside>
    </div>
  );
}
