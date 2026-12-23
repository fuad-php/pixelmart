import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Banknote, Copyright, FileText, Gavel, RefreshCw, ShieldCheck, UserX } from "lucide-react";
import { SITE } from "@/lib/constants";
import { PageHeader } from "@/components/shared/page-header";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The rules for buying and selling digital products on PixelMart.",
};

const UPDATED = "January 2026";

const SECTIONS = [
  {
    id: "acceptance",
    icon: FileText,
    title: "1. Acceptance of these terms",
    body: [
      `These Terms of Service ("Terms") govern your use of ${SITE.name}, a multi-vendor marketplace for digital products. By creating an account, buying a product or opening a seller store, you agree to these Terms.`,
      "If you use PixelMart on behalf of a company, you confirm that you have authority to bind that company to these Terms.",
    ],
  },
  {
    id: "accounts",
    icon: ShieldCheck,
    title: "2. Accounts and roles",
    body: [
      "Every new account starts as a buyer. PixelMart has three roles — buyer, seller and admin — and your role determines what you can do.",
    ],
    list: [
      "Keep your login details secure and let us know immediately if you suspect unauthorized access.",
      "You must provide accurate information and be at least 13 years old to use PixelMart.",
      "Seller access is granted only after an admin approves your seller application. You cannot promote yourself to seller or admin.",
      "We may block or unblock accounts that violate these Terms. A blocked account cannot sign in, purchase, download or sell.",
    ],
  },
  {
    id: "buying",
    icon: Banknote,
    title: "3. Buying digital products",
    body: [
      "All prices are shown in US dollars. Prices, discounts and coupon amounts are recalculated on the server at checkout — the amount shown before you pay is the amount charged.",
      "Payments are processed by Stripe on Stripe's hosted checkout page. An order is marked paid only after Stripe confirms the payment; PixelMart staff cannot mark orders as paid manually.",
      "Because digital products are delivered instantly, all sales are generally final once a download link has been issued. If a file is corrupted, missing or materially different from its listing, contact support and we will work with the seller to fix it or arrange a refund where appropriate.",
    ],
  },
  {
    id: "licenses",
    icon: Copyright,
    title: "4. Licenses and acceptable use",
    body: [
      "Unless a listing says otherwise, buying a digital product grants you a non-exclusive, non-transferable license to use it for personal or commercial projects. You may not resell, redistribute, sublicense or share the original files as standalone products or as part of a competing marketplace.",
      "You agree not to misuse the marketplace — including attempting to bypass access controls, scraping private files, posting unlawful or misleading content, or interfering with other users' accounts.",
    ],
  },
  {
    id: "sellers",
    icon: BadgeCheck,
    title: "5. Selling on PixelMart",
    body: [
      "Sellers keep 90% of each sale; PixelMart retains a 10% platform commission. Commission is shown on every sale and in your earnings dashboard.",
      "When you upload a product you confirm that you own or have the rights to distribute it and that it does not infringe anyone else's intellectual property.",
      "Every new or edited product is reviewed by an admin before it appears in the catalog. We may reject or archive listings that break these Terms or our quality standards, and we will share a reason with you.",
      "Sellers may not review their own products. Reviews are limited to buyers with a verified paid order.",
      "The optional Verified badge reflects an admin's review of the business details you submit. It is not an endorsement of every product you sell.",
    ],
  },
  {
    id: "updates",
    icon: RefreshCw,
    title: "6. Product updates and availability",
    body: [
      "Sellers can publish changelog updates for approved products. Buyers see updates in their library, along with a notice when a new version was published after their purchase.",
      "We may remove or archive a product if it is reported, rejected or no longer complies with these Terms. Buyers who already paid for a product keep access to the file where technically possible.",
    ],
  },
  {
    id: "termination",
    icon: UserX,
    title: "7. Suspension and termination",
    body: [
      "We may suspend or block an account that violates these Terms, creates risk for other users or is required to be restricted by law. Where reasonable, we will explain the reason and how to contact us.",
      "You can stop using PixelMart at any time and ask for your account to be deleted by contacting us.",
    ],
  },
  {
    id: "liability",
    icon: Gavel,
    title: "8. Disclaimers, liability and changes",
    body: [
      "PixelMart is provided \"as is\". Digital products are created and supplied by independent sellers; we review listings but do not warrant that a product will meet your specific requirements or be error-free.",
      "To the maximum extent permitted by law, PixelMart's total liability arising from your use of the marketplace is limited to the amount you paid for the product giving rise to the claim.",
      "We may update these Terms from time to time. Continued use of PixelMart after changes take effect means you accept the updated Terms.",
    ],
  },
];

export default function TermsPage() {
  return (
    <>
      <section className="relative overflow-hidden border-b border-line">
        <div className="pixel-grid pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
        <div className="container-page relative py-12 md:py-16">
          <PageHeader
            eyebrow="Legal"
            title="Terms of Service"
            description={`The agreement between you and PixelMart when you buy or sell digital products on the marketplace. Last updated ${UPDATED}.`}
          />
        </div>
      </section>

      <div className="container-page py-12 md:py-16">
        <div className="grid gap-10 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-14">
          <aside className="hidden lg:block">
            <nav aria-label="On this page" className="card-base sticky top-[92px] p-5">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">On this page</p>
              <ul className="mt-3 space-y-1.5">
                {SECTIONS.map((section) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="block rounded-lg px-2 py-1.5 text-sm text-ink-muted transition-colors hover:bg-paper hover:text-ink"
                    >
                      {section.title}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>

          <article className="min-w-0 space-y-10">
            {SECTIONS.map((section) => {
              const Icon = section.icon;
              return (
                <section key={section.id} id={section.id} className="scroll-mt-24">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-ink/15 bg-surface text-primary">
                      <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    </span>
                    <h2 className="font-display text-xl font-bold tracking-tight text-ink sm:text-2xl">{section.title}</h2>
                  </div>
                  <div className="mt-4 space-y-3.5 text-[15px] leading-relaxed text-ink-muted">
                    {section.body.map((paragraph) => (
                      <p key={paragraph.slice(0, 40)} className="max-w-[70ch]">
                        {paragraph}
                      </p>
                    ))}
                    {section.list ? (
                      <ul className="max-w-[70ch] space-y-2.5">
                        {section.list.map((item) => (
                          <li key={item.slice(0, 40)} className="flex items-start gap-2.5">
                            <span className="mt-2 inline-flex shrink-0 gap-0.5" aria-hidden="true">
                              <span className="h-1.5 w-1.5 bg-primary" />
                              <span className="h-1.5 w-1.5 bg-lime" />
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </section>
              );
            })}

            <section id="contact" className="scroll-mt-24 rounded-2xl border border-ink bg-ink p-6 text-paper shadow-hard sm:p-8">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-lime">Questions about the terms?</p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-paper">We&apos;re happy to clarify.</h2>
              <p className="mt-2 max-w-[56ch] text-sm leading-relaxed text-paper/65">
                Reach the team at{" "}
                <a href={`mailto:${SITE.email}`} className="font-medium text-lime underline-offset-4 hover:underline">
                  {SITE.email}
                </a>{" "}
                or through the contact page.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link href="/contact" className="inline-flex items-center gap-2 rounded-[10px] border border-ink bg-lime px-4 py-2.5 text-sm font-semibold text-ink shadow-hard-sm transition-transform hover:-translate-y-px">
                  Contact us
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link href="/privacy" className="inline-flex items-center gap-2 rounded-[10px] border border-paper/30 px-4 py-2.5 text-sm font-semibold text-paper transition-colors hover:border-lime hover:text-lime">
                  Read Privacy Policy
                </Link>
              </div>
            </section>
          </article>
        </div>
      </div>
    </>
  );
}
