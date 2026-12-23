import Link from "next/link";
import { ArrowRight, BadgeCheck, ChartNoAxesColumn, UploadCloud } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Reveal } from "@/components/shared/reveal";

const PERKS = [
  { icon: UploadCloud, label: "Upload once, sell forever" },
  { icon: ChartNoAxesColumn, label: "Live sales & earnings dashboard" },
  { icon: BadgeCheck, label: "Earn a verified creator badge" },
];

/** Closing call-to-action for aspiring sellers. */
export function SellerCta() {
  return (
    <section className="container-page py-16 md:py-20" aria-labelledby="home-seller-cta">
      <Reveal>
        <div className="relative overflow-hidden rounded-[20px] border border-ink bg-lime p-7 shadow-hard-lg sm:p-10 md:p-12">
          <div className="pixel-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
          <span
            className="pointer-events-none absolute -bottom-10 -right-6 select-none font-display text-[180px] font-bold leading-none tracking-tighter text-ink/[0.07]"
            aria-hidden="true"
          >
            Sell
          </span>
          <div className="relative grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr]">
            <div>
              <p className="eyebrow inline-flex items-center gap-2 text-ink/70">
                <span className="inline-flex gap-0.5" aria-hidden="true">
                  <span className="h-2 w-2 bg-ink" />
                  <span className="h-2 w-2 bg-primary" />
                </span>
                For creators
              </p>
              <h2 className="display-2 mt-3 text-ink">
                Your files are good.
                <br />
                Put them to work.
              </h2>
              <p className="mt-4 max-w-[56ch] text-base leading-relaxed text-ink/75">
                Apply for a seller store, get approved by a human, then publish templates, kits, code and guides to buyers
                who are already looking for them. Keep 90% of every sale — we handle checkout, delivery and receipts.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href="/become-a-seller" className={buttonVariants({ variant: "primary", size: "lg" })}>
                  Become a seller
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link href="/about" className={cn(buttonVariants({ variant: "secondary", size: "lg" }))}>
                  How PixelMart works
                </Link>
              </div>
            </div>
            <ul className="space-y-3">
              {PERKS.map((perk) => {
                const Icon = perk.icon;
                return (
                  <li
                    key={perk.label}
                    className="flex items-center gap-3 rounded-xl border border-ink/20 bg-surface/80 px-4 py-3.5 text-sm font-semibold text-ink shadow-[2px_2px_0_0_rgba(21,21,21,0.12)] backdrop-blur-sm"
                  >
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-ink bg-ink text-lime">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    {perk.label}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

export default SellerCta;
