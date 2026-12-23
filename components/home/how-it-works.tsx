import { Reveal } from "@/components/shared/reveal";
import { SectionHeading } from "@/components/products/product-section";

const STEPS = [
  {
    number: "01",
    title: "Find the asset",
    body: "Search, filter by category, price, rating or file type — or describe your brief to Pixel AI and let it shortlist the catalog.",
  },
  {
    number: "02",
    title: "Pay securely",
    body: "Add to cart, apply a coupon and finish on Stripe's hosted checkout. Prices and discounts are always recalculated on the server.",
  },
  {
    number: "03",
    title: "Download & build",
    body: "The file unlocks in your library the moment payment is verified, with signed links and changelog updates whenever a creator ships a new version.",
  },
];

export function HowItWorks() {
  return (
    <section className="container-page py-16 md:py-20" aria-labelledby="home-how">
      <Reveal>
        <SectionHeading
          eyebrow="How it works"
          title="From brief to build in three steps."
          description="No subscriptions, no seat counting. Buy once, download instantly, keep the files."
        />
      </Reveal>
      <ol className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
        {STEPS.map((step, index) => (
          <Reveal key={step.number} delay={index * 0.07}>
            <li className="card-base relative flex h-full flex-col overflow-hidden p-6">
              <span
                className="pointer-events-none absolute -right-2 -top-4 font-display text-[88px] font-bold leading-none tracking-tighter text-ink/[0.06]"
                aria-hidden="true"
              >
                {step.number}
              </span>
              <span className="inline-flex w-fit items-center gap-2 rounded-full border border-ink bg-lime px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-ink shadow-hard-sm">
                Step {step.number}
              </span>
              <h3 className="mt-5 font-display text-xl font-bold tracking-tight text-ink">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{step.body}</p>
              <span className="mt-auto inline-flex gap-0.5 pt-6" aria-hidden="true">
                <span className="h-2 w-2 bg-primary" />
                <span className="h-2 w-2 bg-ink" />
                <span className="h-2 w-2 bg-lime" />
              </span>
            </li>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}

export default HowItWorks;
