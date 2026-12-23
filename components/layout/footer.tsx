import Link from "next/link";
import { Mail } from "lucide-react";
import { SITE, SOCIAL_LINKS } from "@/lib/constants";
import { Logo } from "@/components/brand/logo";

/** The new X (Twitter) logo. */
function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.451-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117l11.966 15.644Z" />
    </svg>
  );
}

/** Brand marks are inlined because lucide-react no longer ships brand icons. */
function GithubIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.75 2.69 1.25 3.35.96.1-.75.4-1.25.72-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.05 0 0 .96-.31 3.15 1.18a10.9 10.9 0 0 1 2.87-.39c.97 0 1.96.13 2.87.39 2.19-1.49 3.15-1.18 3.15-1.18.62 1.59.23 2.76.11 3.05.73.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.38-5.25 5.67.41.35.78 1.05.78 2.12 0 1.53-.01 2.76-.01 3.14 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

function LinkedinIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.47-.9 1.63-1.85 3.36-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29ZM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.72v20.55C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.72C24 .77 23.2 0 22.22 0Z" />
    </svg>
  );
}

function DribbbleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 0C5.37 0 0 5.37 0 12s5.37 12 12 12 12-5.37 12-12S18.63 0 12 0Zm7.94 5.54a10.2 10.2 0 0 1 2.3 6.36c-.33-.07-3.66-.74-7.01-.32-.08-.18-.15-.36-.23-.54-.2-.48-.43-.96-.66-1.42 3.71-1.51 5.4-3.69 5.6-4.08ZM12 1.8c2.6 0 4.98.98 6.79 2.58-.17.34-1.68 2.39-5.27 3.73A52.2 52.2 0 0 0 9.66 2.16 10.3 10.3 0 0 1 12 1.8ZM7.66 2.77a62 62 0 0 1 3.86 5.91c-4.43 1.18-8.35 1.16-8.77 1.15a10.26 10.26 0 0 1 4.91-7.06ZM1.8 12v-.3c.41.01 5.02.07 9.78-1.36.27.53.53 1.07.77 1.61l-.38.11c-4.9 1.58-7.5 5.91-7.72 6.28A10.17 10.17 0 0 1 1.8 12ZM12 22.2a10.2 10.2 0 0 1-6.3-2.17c.17-.36 2.12-4.11 7.52-6l.07-.02a42.6 42.6 0 0 1 2.19 7.79c-1.07.26-2.2.4-3.48.4Zm5.22-1.25a44 44 0 0 0-2-7.63c3.16-.5 5.93.32 6.28.43a10.25 10.25 0 0 1-4.28 7.2Z" />
    </svg>
  );
}

function SocialIcon({ kind }: { kind: (typeof SOCIAL_LINKS)[number]["kind"] }) {
  if (kind === "x") return <XIcon className="h-4 w-4" />;
  if (kind === "github") return <GithubIcon className="h-4 w-4" />;
  if (kind === "linkedin") return <LinkedinIcon className="h-4 w-4" />;
  return <DribbbleIcon className="h-4 w-4" />;
}

const QUICK_LINKS = [
  { href: "/explore", label: "Explore products" },
  { href: "/explore?sort=best_selling", label: "Best sellers" },
  { href: "/become-a-seller", label: "Become a seller" },
  { href: "/checkout", label: "Your cart" },
  { href: "/about", label: "About PixelMart" },
];

const SUPPORT_LINKS = [
  { href: "/contact", label: "Contact us" },
  { href: "/login", label: "Log in" },
  { href: "/register", label: "Create an account" },
  { href: "/dashboard", label: "Your dashboard" },
];

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="relative mt-auto overflow-hidden bg-ink text-paper">
      <div className="pixel-grid-dark pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="container-page relative py-14 md:py-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-4">
            <Logo tone="paper" />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-paper/70">{SITE.description}</p>
            <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.16em] text-paper/45">
              Spec sheet No. 001 · Est. 2026
            </p>
            <ul className="mt-5 flex items-center gap-2.5" aria-label="PixelMart on social media">
              {SOCIAL_LINKS.map((social) => (
                <li key={social.kind}>
                  <a
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.name}
                    title={social.name}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-paper/20 bg-paper/5 text-paper transition-all hover:-translate-y-0.5 hover:border-lime hover:bg-lime hover:text-ink"
                  >
                    <SocialIcon kind={social.kind} />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <nav aria-label="Marketplace" className="lg:col-span-2">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-lime">Marketplace</h2>
            <ul className="mt-4 space-y-2.5">
              {QUICK_LINKS.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="text-sm text-paper/75 underline-offset-4 transition-colors hover:text-paper hover:underline">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Support" className="lg:col-span-2">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-lime">Support</h2>
            <ul className="mt-4 space-y-2.5">
              {SUPPORT_LINKS.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="text-sm text-paper/75 underline-offset-4 transition-colors hover:text-paper hover:underline">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="lg:col-span-4">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-lime">Get in touch</h2>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-paper/70">
              Questions about a purchase, a payouts schedule or selling on PixelMart? A real person replies within one
              business day.
            </p>
            <a
              href={`mailto:${SITE.email}`}
              className="mt-4 inline-flex items-center gap-2.5 rounded-[10px] border border-paper/20 bg-paper/5 px-3.5 py-2.5 font-mono text-sm text-paper transition-colors hover:border-lime hover:text-lime"
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              {SITE.email}
            </a>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="rounded-full border border-paper/15 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-paper/60">
                Stripe secured
              </span>
              <span className="rounded-full border border-paper/15 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-paper/60">
                Instant downloads
              </span>
              <span className="rounded-full border border-paper/15 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-paper/60">
                Verified creators
              </span>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-paper/15 pt-6 text-sm text-paper/55 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {SITE.name}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link href="/privacy" className="underline-offset-4 transition-colors hover:text-paper hover:underline">
              Privacy Policy
            </Link>
            <Link href="/terms" className="underline-offset-4 transition-colors hover:text-paper hover:underline">
              Terms &amp; Conditions
            </Link>
            <span className="hidden font-mono text-[11px] uppercase tracking-[0.16em] text-paper/35 sm:inline">
              Made for creators
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
