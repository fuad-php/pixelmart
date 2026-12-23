import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  CheckCircle2,
  ClipboardCheck,
  LayoutDashboard,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  Wallet,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { Reveal } from "@/components/shared/reveal";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "About",
  description:
    "PixelMart is a multi-vendor marketplace for launch-ready digital products — reviewed listings, secure Stripe checkout, instant downloads and transparent creator payouts.",
};

const STATS = [
  { label: "Creator payout", value: "90%" },
  { label: "Platform fee", value: "10%" },
  { label: "Product categories", value: "8" },
  { label: "Human review", value: "100%" },
];

const PILLARS = [
  {
    icon: ShieldCheck,
    title: "Reviewed before it goes live",
    body: "Every listing is checked by a human reviewer before it reaches the catalog. Pending, approved, rejected and archived states are visible to sellers so nobody is left guessing.",
    tag: "Catalog moderation",
  },
  {
    icon: Banknote,
    title: "Payments verified on the server",
    body: "Checkout sessions are created by Stripe from our Express API, and orders only flip to paid after Stripe confirms the payment. No card data touches PixelMart and there is no manual mark-as-paid switch.",
    tag: "Stripe Checkout",
  },
  {
    icon: UploadCloud,
    title: "Private files, signed links",
    body: "Product files are stored privately and never exposed publicly. Buyers receive a short-lived signed download link only after the server confirms they own a paid order.",
    tag: "Private storage",
  },
  {
    icon: Sparkles,
    title: "AI discovery with a real fallback",
    body: "Pixel AI reads your brief and recommends real, approved products with a reason for each pick. If the AI provider is unavailable, a deterministic keyword search keeps the finder useful.",
    tag: "Google Gemini",
  },
];

const STEPS = [
  {
    icon: ClipboardCheck,
    number: "01",
    title: "Buyers browse and buy",
    body: "Search, filter or ask Pixel AI. Add products to a cart, apply a coupon and complete payment on Stripe's hosted checkout.",
  },
  {
    icon: LayoutDashboard,
    number: "02",
    title: "Creators list and ship updates",
    body: "Approved sellers upload a private file and listing details, pass admin review, then publish changelog updates that buyers see in their library.",
  },
  {
    icon: Wallet,
    number: "03",
    title: "Everyone sees the numbers",
    body: "Sellers track gross sales, platform commission and net earnings. Admins monitor revenue, orders and payments without ever altering payment status by hand.",
  },
];

const VALUES = [
  {
    title: "Spec sheets over hype",
    body: "File type, file size, version history and verified-buyer reviews are on every listing. You know exactly what you are buying before you pay.",
  },
  {
    title: "One purchase, lifetime access",
    body: "No subscriptions and no seat counting. Buy a digital product once and keep downloading it from your library whenever you need it.",
  },
  {
    title: "Fair terms for creators",
    body: "Creators keep 90% of every sale. The 10% platform fee covers checkout, secure delivery, receipts and marketplace operations.",
  },
];

export default function AboutPage() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-line">
        <div className="pixel-grid pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-lime/50 blur-3xl" aria-hidden="true" />
        <div className="container-page relative py-14 md:py-20">
          <PageHeader
            eyebrow="About PixelMart"
            title="A digital marketplace with a spec sheet."
            description="PixelMart brings independent designers and developers together with buyers who need launch-ready assets — website templates, UI kits, source code, graphics, illustrations, e-books and more. Every listing is reviewed, every payment is verified and every file is delivered through a private signed link."
            actions={
              <>
                <Link href="/explore" className={buttonVariants({ variant: "primary", size: "lg" })}>
                  Explore products
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link href="/become-a-seller" className={buttonVariants({ variant: "secondary", size: "lg" })}>
                  Start selling
                </Link>
              </>
            }
          />
          <dl className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {STATS.map((stat) => (
              <div key={stat.label} className="rounded-xl border border-ink/15 bg-surface px-4 py-4 shadow-soft">
                <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">{stat.label}</dt>
                <dd className="mt-1.5 font-display text-3xl font-bold leading-none tracking-tight text-ink">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Pillars */}
      <section className="container-page py-16 md:py-20">
        <Reveal>
          <div className="max-w-2xl">
            <p className="eyebrow flex items-center gap-2 text-primary">
              <span className="inline-flex gap-0.5" aria-hidden="true">
                <span className="h-2 w-2 bg-ink" />
                <span className="h-2 w-2 bg-lime" />
              </span>
              What makes it different
            </p>
            <h2 className="display-2 mt-3 text-ink">Built so both sides can trust the deal.</h2>
            <p className="mt-3 max-w-[60ch] text-base leading-relaxed text-ink-muted">
              Marketplaces break when buyers cannot tell what they are getting or creators cannot tell how they will get
              paid. PixelMart is designed around those two questions.
            </p>
          </div>
        </Reveal>
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2">
          {PILLARS.map((pillar, index) => {
            const Icon = pillar.icon;
            return (
              <Reveal key={pillar.title} delay={index * 0.05}>
                <article className="card-base flex h-full flex-col p-6">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-ink bg-ink text-lime">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="rounded-full border border-ink/15 bg-paper px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                      {pillar.tag}
                    </span>
                  </div>
                  <h3 className="mt-5 font-display text-xl font-bold tracking-tight text-ink">{pillar.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">{pillar.body}</p>
                </article>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* How it works */}
      <section className="border-y border-line bg-surface/60">
        <div className="container-page py-16 md:py-20">
          <Reveal>
            <div className="max-w-2xl">
              <p className="eyebrow text-primary">How PixelMart works</p>
              <h2 className="display-2 mt-3 text-ink">Three sides, one clear flow.</h2>
            </div>
          </Reveal>
          <ol className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              return (
                <Reveal key={step.number} delay={index * 0.06}>
                  <li className="card-base relative flex h-full flex-col overflow-hidden p-6">
                    <span
                      className="pointer-events-none absolute -right-2 -top-4 font-display text-[88px] font-bold leading-none tracking-tighter text-ink/[0.06]"
                      aria-hidden="true"
                    >
                      {step.number}
                    </span>
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-ink bg-lime text-ink shadow-hard-sm">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-5 font-display text-xl font-bold tracking-tight text-ink">{step.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-muted">{step.body}</p>
                  </li>
                </Reveal>
              );
            })}
          </ol>
        </div>
      </section>

      {/* Values + CTA */}
      <section className="container-page py-16 md:py-20">
        <div className="grid gap-10 lg:grid-cols-[1fr_0.9fr] lg:gap-14">
          <div>
            <Reveal>
              <p className="eyebrow text-primary">Our principles</p>
              <h2 className="display-2 mt-3 text-ink">What we optimise for.</h2>
            </Reveal>
            <ul className="mt-7 space-y-5">
              {VALUES.map((value, index) => (
                <Reveal key={value.title} delay={index * 0.05}>
                  <li className="flex gap-3.5">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
                    <div>
                      <h3 className="font-display text-lg font-bold tracking-tight text-ink">{value.title}</h3>
                      <p className="mt-1 text-[15px] leading-relaxed text-ink-muted">{value.body}</p>
                    </div>
                  </li>
                </Reveal>
              ))}
            </ul>
          </div>

          <Reveal delay={0.1}>
            <div className="relative h-full overflow-hidden rounded-[20px] border border-ink bg-ink p-7 text-paper shadow-hard-lg sm:p-8">
              <div className="pixel-grid-dark pointer-events-none absolute inset-0" aria-hidden="true" />
              <div className="pointer-events-none absolute -right-16 bottom-0 h-56 w-56 rounded-full bg-primary/40 blur-3xl" aria-hidden="true" />
              <div className="relative flex h-full flex-col">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-lime/40 bg-lime text-ink">
                  <BadgeCheck className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="mt-5 font-display text-[clamp(1.7rem,2.8vw,2.2rem)] font-bold leading-[1.08] tracking-tight text-paper">
                  Ready to open your storefront?
                </h2>
                <p className="mt-3 max-w-[46ch] text-[15px] leading-relaxed text-paper/65">
                  Apply in a couple of minutes. Once an admin approves your application, your buyer account becomes a seller
                  account with a full dashboard for products, sales, earnings and verification.
                </p>
                <ul className="mt-6 space-y-2.5 text-sm text-paper/75">
                  {[
                    "Keep 90% of every sale — 10% platform fee",
                    "Publish changelog updates buyers actually see",
                    "Earn a verified creator badge after review",
                  ].map((line) => (
                    <li key={line} className="flex items-start gap-2.5">
                      <span className="mt-1.5 inline-flex gap-0.5" aria-hidden="true">
                        <span className="h-1.5 w-1.5 bg-lime" />
                        <span className="h-1.5 w-1.5 bg-primary" />
                      </span>
                      <span className="leading-relaxed">{line}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-auto flex flex-wrap gap-3 pt-8">
                  <Link href="/become-a-seller" className={buttonVariants({ variant: "lime", size: "lg" })}>
                    Become a seller
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/contact"
                    className={cn(buttonVariants({ variant: "outline", size: "lg" }), "border-paper/30 text-paper hover:border-lime hover:bg-transparent hover:text-lime")}
                  >
                    Talk to us
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
