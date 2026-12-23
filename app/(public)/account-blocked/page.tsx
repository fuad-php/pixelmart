"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Ban, LogOut, Mail, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { authClient, useSession } from "@/lib/auth-client";
import { clearTokenCache } from "@/lib/api";
import { SITE } from "@/lib/constants";
import { getErrorMessage } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";

/**
 * Landing page for blocked accounts. The API rejects every request from a
 * blocked user (including downloads and checkout) with ACCOUNT_BLOCKED, and
 * `apiFetch` routes them here. Signing out clears the browser session.
 */
export default function AccountBlockedPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const user = session?.user as { email?: string | null; name?: string | null } | undefined;
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await authClient.signOut();
      clearTokenCache();
      toast.success("Signed out", { description: "You can sign in again once your account is restored." });
      router.replace("/");
      router.refresh();
    } catch (error) {
      toast.error("Could not sign out", { description: getErrorMessage(error) });
      setSigningOut(false);
    }
  };

  return (
    <div className="relative overflow-hidden">
      <div className="pixel-grid pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
      <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-blush/70 blur-3xl" aria-hidden="true" />
      <div className="container-page relative py-16 md:py-24">
        <div className="mx-auto max-w-2xl">
          <div className="card-base relative overflow-hidden p-6 shadow-hard sm:p-10">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-ink bg-danger text-white shadow-hard-sm">
                <Ban className="h-6 w-6" aria-hidden="true" />
              </span>
              <span className="inline-flex gap-1" aria-hidden="true">
                <span className="h-2.5 w-2.5 bg-danger" />
                <span className="h-2.5 w-2.5 bg-ink" />
                <span className="h-2.5 w-2.5 bg-ink/20" />
              </span>
            </div>

            <p className="eyebrow mt-6 text-danger">Account restricted</p>
            <h1 className="display-2 mt-3 text-ink">Your account has been blocked.</h1>
            <p className="mt-4 max-w-[58ch] text-[15px] leading-relaxed text-ink-muted">
              An administrator has restricted{" "}
              {user?.email ? <strong className="font-semibold text-ink">{user.email}</strong> : "this account"} on
              PixelMart. While blocked, you can&apos;t buy products, download files, leave reviews, publish listings or
              use any dashboard — every request is rejected by the server.
            </p>

            <ul className="mt-6 grid gap-3 sm:grid-cols-3">
              {[
                { title: "Purchases paused", body: "Checkout and new orders are disabled." },
                { title: "Downloads paused", body: "Signed download links won't be issued." },
                { title: "Dashboards locked", body: "Buyer, seller and admin areas are closed." },
              ].map((item) => (
                <li key={item.title} className="rounded-xl border border-line bg-paper px-3.5 py-3">
                  <p className="font-display text-sm font-bold tracking-tight text-ink">{item.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">{item.body}</p>
                </li>
              ))}
            </ul>

            <div className="mt-7 rounded-2xl border border-ink bg-ink p-5 text-paper">
              <p className="flex items-center gap-2 font-display text-base font-bold tracking-tight">
                <ShieldCheck className="h-4 w-4 text-lime" aria-hidden="true" />
                Think this was a mistake?
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-paper/70">
                Email our support team at{" "}
                <a href={`mailto:${SITE.supportEmail}`} className="font-medium text-lime underline-offset-4 hover:underline">
                  {SITE.supportEmail}
                </a>{" "}
                or use the contact form. Include the email address on the account and we&apos;ll review the restriction.
                If the block is lifted, sign in again to regain access.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <a
                  href={`mailto:${SITE.supportEmail}?subject=Account%20restriction%20appeal`}
                  className="inline-flex items-center gap-2 rounded-[10px] border border-ink bg-lime px-4 py-2.5 text-sm font-semibold text-ink shadow-hard-sm transition-transform hover:-translate-y-px"
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  Email support
                </a>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 rounded-[10px] border border-paper/30 px-4 py-2.5 text-sm font-semibold text-paper transition-colors hover:border-lime hover:text-lime"
                >
                  Contact form
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Button variant="secondary" size="lg" loading={signingOut} onClick={handleSignOut}>
                {!signingOut ? <LogOut className="h-4 w-4" aria-hidden="true" /> : null}
                Sign out of this account
              </Button>
              <Link href="/" className={buttonVariants({ variant: "ghost", size: "lg" })}>
                Browse as a visitor
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
