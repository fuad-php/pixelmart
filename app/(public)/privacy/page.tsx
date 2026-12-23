import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Cookie, Database, Eye, LockKeyhole, Mail, Scale, ShieldCheck, UserCheck } from "lucide-react";
import { SITE } from "@/lib/constants";
import { PageHeader } from "@/components/shared/page-header";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How PixelMart collects, uses, stores and protects your personal data.",
};

const UPDATED = "January 2026";

const SECTIONS = [
  {
    id: "overview",
    icon: ShieldCheck,
    title: "1. Overview",
    body: [
      `${SITE.name} ("PixelMart", "we", "us") operates a multi-vendor marketplace for digital products. This Privacy Policy explains what information we collect when you use the marketplace, why we collect it, how it is stored and the choices you have.`,
      "By creating an account or using PixelMart you agree to this policy. If you do not agree, please do not use the service.",
    ],
  },
  {
    id: "information-we-collect",
    icon: Database,
    title: "2. Information we collect",
    body: ["We keep data collection to what the marketplace actually needs to work:"],
    list: [
      "Account details — your name, email address, optional profile photo URL, phone number and bio. Passwords are stored only as salted hashes by our authentication provider; we never see your plain-text password.",
      "Seller details — store name, store description, portfolio link, contact phone and, if you apply for verification, your legal name, business type and a link to a supporting document.",
      "Order and payment records — the products in an order, amounts, discounts applied, order status, and limited payment metadata from Stripe such as the card brand, last four digits, receipt link and transaction identifiers. Full card numbers never reach PixelMart's servers.",
      "Activity data — products in your wishlist, reviews you write, download timestamps and counts, and the messages you send through the contact form.",
      "Technical data — the minimal information needed to keep sessions secure, such as authentication cookies and request logs used for rate limiting and abuse prevention.",
    ],
  },
  {
    id: "how-we-use",
    icon: Eye,
    title: "3. How we use your information",
    body: ["Your information is used to:"],
    list: [
      "Create and secure your account and keep you signed in across page reloads.",
      "Process orders, verify payments with Stripe, issue signed download links and maintain your library of purchases.",
      "Operate seller features such as product review, changelog updates, sales dashboards and verification badges.",
      "Prevent fraud, abuse and policy violations, including blocking accounts that break our terms.",
      "Respond to support requests and send essential service messages about your orders or account.",
      "Produce aggregated, non-identifying statistics — for example, total sales per category — to understand how the marketplace is performing.",
    ],
  },
  {
    id: "service-providers",
    icon: LockKeyhole,
    title: "4. Service providers we share data with",
    body: [
      "We do not sell your personal data. We share only what is necessary with the providers that power PixelMart:",
    ],
    list: [
      "Stripe — processes payments and hosts the checkout page. Stripe receives your email address and order total when you start a payment.",
      "Cloudinary — stores product images and private product files, and generates short-lived signed download links for buyers.",
      "Google Gemini — receives the text of the brief you type into Pixel AI Finder, plus catalog context, to generate product recommendations. Do not include sensitive personal information in AI prompts.",
      "MongoDB Atlas — hosts our database in the cloud with encryption in transit.",
      "Our hosting providers — host the web application and API and process standard request logs.",
    ],
  },
  {
    id: "cookies",
    icon: Cookie,
    title: "5. Cookies and local storage",
    body: [
      "PixelMart uses a small number of essential cookies for authentication. We do not use advertising or third-party tracking cookies.",
      "Your shopping cart and product comparison list are stored in your browser's local storage so they survive page reloads. You can clear them at any time by removing the items or clearing your browser data.",
    ],
  },
  {
    id: "retention",
    icon: UserCheck,
    title: "6. Data retention and your rights",
    body: [
      "Account and order records are kept for as long as your account is active and for a reasonable period afterwards where needed for accounting, tax and fraud-prevention purposes. Contact-form messages are retained for up to 200 recent entries.",
      "You can update your profile details at any time from your dashboard. To request a copy of your data, correction of inaccurate information, or deletion of your account, email us at the address below. We aim to respond within 30 days.",
    ],
  },
  {
    id: "security",
    icon: Scale,
    title: "7. Security, children and changes",
    body: [
      "Passwords are hashed, API requests are authenticated with short-lived tokens, payment verification happens server-side, and product files are stored privately and delivered through expiring signed links.",
      "PixelMart is not intended for children under 13, and we do not knowingly collect their data. If you believe a child has created an account, contact us and we will remove it.",
      "We may update this policy from time to time. Material changes will be announced on this page with a new effective date.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <>
      <section className="relative overflow-hidden border-b border-line">
        <div className="pixel-grid pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
        <div className="container-page relative py-12 md:py-16">
          <PageHeader
            eyebrow="Legal"
            title="Privacy Policy"
            description={`How PixelMart collects, uses and protects your information. Last updated ${UPDATED}.`}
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
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-lime">Privacy questions</p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-paper">Need to reach our team?</h2>
              <p className="mt-2 max-w-[56ch] text-sm leading-relaxed text-paper/65">
                Email{" "}
                <a href={`mailto:${SITE.email}`} className="font-medium text-lime underline-offset-4 hover:underline">
                  {SITE.email}
                </a>{" "}
                or use the contact form and we&apos;ll get back to you within one business day.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link href="/contact" className="inline-flex items-center gap-2 rounded-[10px] border border-ink bg-lime px-4 py-2.5 text-sm font-semibold text-ink shadow-hard-sm transition-transform hover:-translate-y-px">
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  Contact us
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link href="/terms" className="inline-flex items-center gap-2 rounded-[10px] border border-paper/30 px-4 py-2.5 text-sm font-semibold text-paper transition-colors hover:border-lime hover:text-lime">
                  Read Terms of Service
                </Link>
              </div>
            </section>
          </article>
        </div>
      </div>
    </>
  );
}
