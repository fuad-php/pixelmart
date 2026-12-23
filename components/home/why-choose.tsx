import { BadgeCheck, Download, LayoutDashboard, ShieldCheck } from "lucide-react";
import { Reveal } from "@/components/shared/reveal";
import { SectionHeading } from "@/components/products/product-section";

const FEATURES = [
  {
    icon: ShieldCheck,
    title: "Secure purchases",
    body: "Payments are created and verified by Stripe on the server. No card details ever touch PixelMart, and totals are recalculated server-side.",
    tag: "Stripe Checkout",
  },
  {
    icon: Download,
    title: "Instant downloads",
    body: "Paid files live in private storage. Your library issues a short-lived signed link only after the server confirms a paid order.",
    tag: "Private + signed",
  },
  {
    icon: LayoutDashboard,
    title: "Creator tools",
    body: "Apply for a store, upload products for review, publish changelog updates and track gross, commission and net earnings in one dashboard.",
    tag: "90% payout",
  },
  {
    icon: BadgeCheck,
    title: "Transparent info",
    body: "Every listing shows file type, size, version history and verified-buyer reviews before you buy. Nothing hidden behind a paywall.",
    tag: "Reviewed listings",
  },
];

/** Dark band explaining the marketplace's four pillars. */
export function WhyChoose() {
  return (
    <section className="relative overflow-hidden bg-ink text-paper" aria-labelledby="home-why">
      <div className="pixel-grid-dark pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="container-page relative py-16 md:py-24">
        <Reveal>
          <SectionHeading
            tone="dark"
            eyebrow="Why PixelMart"
            title="A marketplace with a spec sheet."
            description="Every flow is built to answer one question: can a buyer trust what they are getting, and can a creator trust they will get paid?"
          />
        </Reveal>
        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <Reveal key={feature.title} delay={index * 0.06}>
                <article className="flex h-full flex-col rounded-[14px] border border-paper/15 bg-paper/[0.05] p-5 transition-colors hover:border-lime/60 hover:bg-paper/[0.08]">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-lime/40 bg-lime text-ink">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="inline-flex gap-0.5" aria-hidden="true">
                      <span className="h-1.5 w-1.5 bg-paper/30" />
                      <span className="h-1.5 w-1.5 bg-lime" />
                    </span>
                  </div>
                  <h3 className="mt-5 font-display text-xl font-bold tracking-tight text-paper">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-paper/65">{feature.body}</p>
                  <span className="mt-auto inline-flex w-fit rounded-full border border-paper/20 px-2.5 py-1 pt-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-lime [margin-top:1.25rem]">
                    {feature.tag}
                  </span>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default WhyChoose;
