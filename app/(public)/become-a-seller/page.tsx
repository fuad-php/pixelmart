"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Clock,
  LayoutDashboard,
  LogIn,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Store,
  TriangleAlert,
  UploadCloud,
  Wallet,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import type { Role, SellerApplication } from "@/lib/types";
import { ApiError, api } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { formatDate, roleDashboard } from "@/lib/format";
import { fieldErrorsFrom, getErrorMessage } from "@/lib/utils";
import { PageHeader } from "@/components/shared/page-header";
import { Reveal } from "@/components/shared/reveal";
import { Button, buttonVariants } from "@/components/ui/button";
import { FieldError, FieldHint, Input, Label, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

const schema = z.object({
  storeName: z.string().trim().min(3, "Store name must be at least 3 characters").max(80, "Store name is too long"),
  storeDescription: z
    .string()
    .trim()
    .min(20, "Tell us what you sell in at least 20 characters")
    .max(1000, "Store description must be 1000 characters or fewer"),
  portfolioUrl: z.union([z.literal(""), z.url("Portfolio link must be a full URL (https://…)")]),
  experience: z.string().trim().max(600, "Experience must be 600 characters or fewer"),
  contactPhone: z
    .string()
    .trim()
    .max(24, "Phone number is too long")
    .regex(/^[+()\-\s\d]*$/, "Phone number can only contain digits, spaces and + ( ) -"),
});

type Field = "storeName" | "storeDescription" | "portfolioUrl" | "experience" | "contactPhone";
type Errors = Partial<Record<Field, string>>;

interface FormState {
  storeName: string;
  storeDescription: string;
  portfolioUrl: string;
  experience: string;
  contactPhone: string;
}

const EMPTY_FORM: FormState = {
  storeName: "",
  storeDescription: "",
  portfolioUrl: "",
  experience: "",
  contactPhone: "",
};

const PERKS = [
  {
    icon: Wallet,
    title: "Keep 90% of every sale",
    body: "The platform fee is a flat 10% — shown transparently in your sales and earnings dashboards.",
  },
  {
    icon: UploadCloud,
    title: "Private, secure file delivery",
    body: "Upload once. Files stay private and buyers get signed, time-limited download links after payment.",
  },
  {
    icon: LayoutDashboard,
    title: "A dashboard built for shipping",
    body: "Track products, moderation status, sales, earnings, reviews and publish changelog updates to buyers.",
  },
  {
    icon: BadgeCheck,
    title: "Earn a verified badge",
    body: "Submit your business details for review and show a Verified badge across your storefront once approved.",
  },
];

const STEPS = [
  { number: "01", title: "Apply", body: "Tell us about your store and the kind of products you plan to sell." },
  { number: "02", title: "Admin review", body: "A human admin reviews your application and approves or rejects it with a reason." },
  { number: "03", title: "Start listing", body: "Your account becomes a seller account. Upload your first product for review." },
];

export default function BecomeASellerPage() {
  const { data: session, isPending } = useSession();
  const user = session?.user as { role?: string | null } | undefined;
  const role = (user?.role || "buyer") as Role;

  const [appLoading, setAppLoading] = useState(false);
  const [appLoaded, setAppLoaded] = useState(false);
  const [application, setApplication] = useState<SellerApplication | null>(null);
  const [loadError, setLoadError] = useState("");

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadApplication = useCallback(async () => {
    setAppLoading(true);
    setLoadError("");
    try {
      const { data } = await api.get<{ application: SellerApplication | null; role: Role }>("/api/seller-applications/me");
      setApplication(data.application);
      if (data.application && data.application.status === "rejected") {
        setForm({
          storeName: data.application.storeName || "",
          storeDescription: data.application.storeDescription || "",
          portfolioUrl: data.application.portfolioUrl || "",
          experience: data.application.experience || "",
          contactPhone: data.application.contactPhone || "",
        });
      }
    } catch (err) {
      setLoadError(getErrorMessage(err, "We could not load your application status right now."));
    } finally {
      setAppLoading(false);
      setAppLoaded(true);
    }
  }, []);

  // Buyers only: check whether they already have an application on file.
  useEffect(() => {
    if (isPending) return;
    if (!session?.user || role !== "buyer") {
      setAppLoaded(true);
      return;
    }
    void loadApplication();
  }, [isPending, session?.user, role, loadApplication]);

  const setField = (key: Field, value: string) => {
    setForm((previous) => ({ ...previous, [key]: value }));
    if (errors[key]) setErrors((previous) => ({ ...previous, [key]: undefined }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");
    const parsed = schema.safeParse({
      storeName: form.storeName.trim(),
      storeDescription: form.storeDescription.trim(),
      portfolioUrl: form.portfolioUrl.trim(),
      experience: form.experience.trim(),
      contactPhone: form.contactPhone.trim(),
    });
    if (!parsed.success) {
      const next: Errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as Field;
        if (key && !next[key]) next[key] = issue.message;
      }
      setErrors(next);
      toast.error("Please fix the highlighted fields.");
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const { data } = await api.post<SellerApplication>("/api/seller-applications", parsed.data);
      setApplication(data);
      toast.success("Application submitted", {
        description: "An admin will review your store shortly. You can track the status on this page.",
      });
      if (typeof document !== "undefined") {
        document.getElementById("application-status")?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    } catch (err) {
      const fields = fieldErrorsFrom(err) as Errors;
      if (Object.keys(fields).length > 0) {
        setErrors(fields);
        toast.error("Please fix the highlighted fields.");
      } else {
        const message = getErrorMessage(err, "We could not submit your application. Please try again.");
        setFormError(message);
        toast.error("Application not submitted", { description: message });
        if (err instanceof ApiError && err.code === "APPLICATION_PENDING") void loadApplication();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const pendingSession = isPending || (Boolean(session?.user) && role === "buyer" && !appLoaded);
  const dashboardHref = roleDashboard(role);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-line">
        <div className="pixel-grid pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-lime/50 blur-3xl" aria-hidden="true" />
        <div className="container-page relative py-12 md:py-16">
          <PageHeader
            eyebrow="Sell on PixelMart"
            title="Turn your files into a storefront."
            description="Apply for a seller account, get approved by a human reviewer, then list templates, UI kits, source code, graphics and guides to buyers who are already searching for them."
          />
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="#apply" className={buttonVariants({ variant: "primary", size: "lg" })}>
              {role === "seller" ? "Go to your storefront dashboard" : role === "buyer" && application ? "View application status" : "Apply now"}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/explore" className={buttonVariants({ variant: "secondary", size: "lg" })}>
              See what sells
            </Link>
          </div>
        </div>
      </section>

      <div className="container-page py-12 md:py-16">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12">
          {/* Main column: status / form */}
          <section id="apply" className="min-w-0 scroll-mt-24" aria-labelledby="apply-heading">
            <p className="eyebrow text-primary">Seller application</p>
            <h2 id="apply-heading" className="display-3 mt-2 text-ink">
              {pendingSession
                ? "Checking your account…"
                : !session?.user
                  ? "Sign in to apply"
                  : role === "seller"
                    ? "You're already a seller"
                    : role === "admin"
                      ? "Admin accounts don't need a store"
                      : application?.status === "pending"
                        ? "Your application is under review"
                        : application?.status === "rejected"
                          ? "Update and re-apply"
                          : "Tell us about your store"}
            </h2>

            <div id="application-status" className="mt-6 scroll-mt-24">
              {pendingSession ? (
                <div className="card-base space-y-4 p-6" aria-busy="true">
                  <Skeleton className="h-6 w-48" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-11 w-36 rounded-[10px]" />
                </div>
              ) : !session?.user ? (
                <div className="card-base p-6 sm:p-8">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-[12px] border border-ink/15 bg-paper">
                    <LogIn className="h-5 w-5 text-ink" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-display text-xl font-bold tracking-tight text-ink">Sign in to apply</h3>
                  <p className="mt-2 max-w-[56ch] text-[15px] leading-relaxed text-ink-muted">
                    Seller applications are tied to your PixelMart account. Log in with a buyer account — or create one in
                    seconds — and we&apos;ll bring you straight back here.
                  </p>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <Link href="/login?redirect=%2Fbecome-a-seller" className={buttonVariants({ variant: "primary", size: "lg" })}>
                      Log in to apply
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                    <Link href="/register?redirect=%2Fbecome-a-seller" className={buttonVariants({ variant: "secondary", size: "lg" })}>
                      Create a buyer account
                    </Link>
                  </div>
                  <p className="mt-4 text-xs leading-relaxed text-ink-muted">
                    Already have a buyer account? Every new account starts as a buyer; seller access is granted only after an
                    admin approves your application.
                  </p>
                </div>
              ) : role === "seller" ? (
                <div className="rounded-2xl border border-success/30 bg-success/10 p-6 sm:p-8">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-[12px] border border-success/30 bg-surface text-success">
                    <BadgeCheck className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-display text-xl font-bold tracking-tight text-ink">Your seller account is active</h3>
                  <p className="mt-2 max-w-[56ch] text-[15px] leading-relaxed text-ink-muted">
                    Head to your seller dashboard to manage products, publish updates, review sales and earnings, and submit
                    your store for verification.
                  </p>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <Link href="/dashboard/seller" className={buttonVariants({ variant: "primary", size: "lg" })}>
                      Open seller dashboard
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                    <Link href="/dashboard/seller/products/add" className={buttonVariants({ variant: "secondary", size: "lg" })}>
                      Add a product
                    </Link>
                  </div>
                </div>
              ) : role === "admin" ? (
                <div className="card-base p-6 sm:p-8">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-[12px] border border-ink/15 bg-paper">
                    <ShieldCheck className="h-5 w-5 text-ink" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-display text-xl font-bold tracking-tight text-ink">You&apos;re signed in as an admin</h3>
                  <p className="mt-2 max-w-[56ch] text-[15px] leading-relaxed text-ink-muted">
                    Admin accounts review seller applications rather than submit them. You can manage applications from the
                    admin console.
                  </p>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <Link href="/dashboard/admin/sellers" className={buttonVariants({ variant: "primary", size: "lg" })}>
                      Review applications
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                    <Link href={dashboardHref} className={buttonVariants({ variant: "secondary", size: "lg" })}>
                      Admin dashboard
                    </Link>
                  </div>
                </div>
              ) : loadError && !application ? (
                <div className="card-base p-6 sm:p-8">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-[12px] border border-danger/30 bg-danger/10 text-danger">
                    <TriangleAlert className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-display text-xl font-bold tracking-tight text-ink">We couldn&apos;t load your application</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">{loadError}</p>
                  <Button variant="primary" className="mt-5" onClick={() => void loadApplication()} loading={appLoading}>
                    {!appLoading ? <RefreshCw className="h-4 w-4" aria-hidden="true" /> : null}
                    Try again
                  </Button>
                </div>
              ) : application?.status === "pending" ? (
                <div className="rounded-2xl border border-warning/30 bg-warning/10 p-6 sm:p-8">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-[12px] border border-warning/30 bg-surface text-warning">
                    <Clock className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-display text-xl font-bold tracking-tight text-ink">Application received — pending review</h3>
                  <p className="mt-2 max-w-[58ch] text-[15px] leading-relaxed text-ink-muted">
                    Thanks for applying! An admin will review your store details shortly. You&apos;ll keep your buyer account
                    in the meantime, and this page will update once a decision is made.
                  </p>
                  <dl className="mt-5 grid gap-3 rounded-xl border border-ink/10 bg-surface/80 p-4 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">Store name</dt>
                      <dd className="mt-1 font-semibold text-ink">{application.storeName}</dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">Submitted</dt>
                      <dd className="mt-1 font-mono text-ink">{formatDate(application.createdAt)}</dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">Description</dt>
                      <dd className="mt-1 leading-relaxed text-ink-muted">{application.storeDescription}</dd>
                    </div>
                  </dl>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <Link href="/dashboard/buyer" className={buttonVariants({ variant: "secondary", size: "md" })}>
                      Go to your buyer dashboard
                    </Link>
                    <Button variant="ghost" size="md" onClick={() => void loadApplication()} loading={appLoading}>
                      {!appLoading ? <RefreshCw className="h-4 w-4" aria-hidden="true" /> : null}
                      Refresh status
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  {application?.status === "rejected" ? (
                    <div role="alert" className="mb-5 rounded-2xl border border-danger/30 bg-danger/10 p-5">
                      <p className="flex items-center gap-2 font-semibold text-danger">
                        <XCircle className="h-5 w-5" aria-hidden="true" />
                        Your previous application wasn&apos;t approved
                      </p>
                      {application.rejectionReason ? (
                        <p className="mt-2 text-sm leading-relaxed text-ink">
                          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                            Reviewer note:
                          </span>{" "}
                          {application.rejectionReason}
                        </p>
                      ) : null}
                      <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                        {formatDate(application.reviewedAt || application.updatedAt)} · You can update the details below and
                        submit again for a fresh review.
                      </p>
                    </div>
                  ) : null}

                  {formError ? (
                    <div
                      role="alert"
                      className="mb-5 flex items-start gap-2.5 rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-3 text-sm font-medium text-danger"
                    >
                      <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="leading-relaxed">{formError}</span>
                    </div>
                  ) : null}

                  <form onSubmit={handleSubmit} noValidate className="card-base space-y-5 p-5 sm:p-6">
                    <div>
                      <Label htmlFor="app-store-name">Store name</Label>
                      <Input
                        id="app-store-name"
                        name="storeName"
                        placeholder="e.g. Northstar Studio"
                        value={form.storeName}
                        onChange={(event) => setField("storeName", event.target.value)}
                        maxLength={80}
                        aria-invalid={errors.storeName ? true : undefined}
                        disabled={submitting}
                      />
                      <FieldError message={errors.storeName} />
                      <FieldHint>This is the public name buyers see on your listings and storefront.</FieldHint>
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <Label htmlFor="app-store-description">What will you sell?</Label>
                        <span className="mb-1.5 font-mono text-[10px] text-ink-muted">{form.storeDescription.length}/1000</span>
                      </div>
                      <Textarea
                        id="app-store-description"
                        name="storeDescription"
                        rows={5}
                        placeholder="Describe your products, who they are for and what makes them worth buying. (At least 20 characters.)"
                        value={form.storeDescription}
                        onChange={(event) => setField("storeDescription", event.target.value)}
                        maxLength={1000}
                        aria-invalid={errors.storeDescription ? true : undefined}
                        disabled={submitting}
                      />
                      <FieldError message={errors.storeDescription} />
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2">
                      <div>
                        <Label htmlFor="app-portfolio">
                          Portfolio or shop link <span className="font-normal text-ink-muted">(optional)</span>
                        </Label>
                        <Input
                          id="app-portfolio"
                          name="portfolioUrl"
                          type="url"
                          inputMode="url"
                          placeholder="https://yourportfolio.com"
                          value={form.portfolioUrl}
                          onChange={(event) => setField("portfolioUrl", event.target.value)}
                          aria-invalid={errors.portfolioUrl ? true : undefined}
                          disabled={submitting}
                        />
                        <FieldError message={errors.portfolioUrl} />
                      </div>
                      <div>
                        <Label htmlFor="app-phone">
                          Contact phone <span className="font-normal text-ink-muted">(optional)</span>
                        </Label>
                        <Input
                          id="app-phone"
                          name="contactPhone"
                          type="tel"
                          autoComplete="tel"
                          placeholder="+1 555 010 2030"
                          value={form.contactPhone}
                          onChange={(event) => setField("contactPhone", event.target.value)}
                          aria-invalid={errors.contactPhone ? true : undefined}
                          disabled={submitting}
                        />
                        <FieldError message={errors.contactPhone} />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <Label htmlFor="app-experience">
                          Experience &amp; track record <span className="font-normal text-ink-muted">(optional)</span>
                        </Label>
                        <span className="mb-1.5 font-mono text-[10px] text-ink-muted">{form.experience.length}/600</span>
                      </div>
                      <Textarea
                        id="app-experience"
                        name="experience"
                        rows={3}
                        placeholder="Past projects, clients, marketplaces you've sold on, or links to work you're proud of."
                        value={form.experience}
                        onChange={(event) => setField("experience", event.target.value)}
                        maxLength={600}
                        disabled={submitting}
                      />
                      <FieldError message={errors.experience} />
                      <FieldHint>Helps reviewers understand your work. You can update it later from your store profile.</FieldHint>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
                      <Button type="submit" variant="primary" size="lg" loading={submitting}>
                        {!submitting ? <Send className="h-4 w-4" aria-hidden="true" /> : null}
                        {application?.status === "rejected" ? "Re-submit application" : "Submit application"}
                      </Button>
                      <p className="text-xs leading-relaxed text-ink-muted">
                        We&apos;ll review your details before enabling selling. Submitting doesn&apos;t change your account role
                        until an admin approves.
                      </p>
                    </div>
                  </form>
                </>
              )}
            </div>

            {/* Steps */}
            <div className="mt-12">
              <h3 className="font-display text-xl font-bold tracking-tight text-ink">How approval works</h3>
              <ol className="mt-5 grid gap-4 sm:grid-cols-3">
                {STEPS.map((step) => (
                  <li key={step.number} className="rounded-xl border border-line bg-surface p-4">
                    <span className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-primary">Step {step.number}</span>
                    <p className="mt-1.5 font-display text-lg font-bold tracking-tight text-ink">{step.title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-ink-muted">{step.body}</p>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          {/* Sidebar */}
          <aside className="space-y-5">
            <div className="relative overflow-hidden rounded-2xl border border-ink bg-ink p-6 text-paper shadow-hard">
              <div className="pixel-grid-dark pointer-events-none absolute inset-0" aria-hidden="true" />
              <div className="relative">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-lime/40 bg-lime text-ink">
                  <Store className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="mt-4 font-display text-2xl font-bold leading-tight tracking-tight text-paper">
                  Everything you need to sell digital products.
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-paper/65">
                  One dashboard for your catalog, orders, reviews and payouts — with admin review that keeps the marketplace
                  trustworthy.
                </p>
                <ul className="mt-5 space-y-3">
                  {[
                    "Unlimited product submissions (each reviewed)",
                    "Changelog updates delivered to buyers' libraries",
                    "Coupon-ready checkout handled by Stripe",
                    "Read-only reviews from verified buyers",
                  ].map((line) => (
                    <li key={line} className="flex items-start gap-2.5 text-sm text-paper/80">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-lime" aria-hidden="true" />
                      <span className="leading-relaxed">{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="grid gap-4">
              {PERKS.map((perk, index) => {
                const Icon = perk.icon;
                return (
                  <Reveal key={perk.title} delay={index * 0.04}>
                    <div className="card-base flex gap-3.5 p-4">
                      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-ink/15 bg-paper text-primary">
                        <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                      </span>
                      <div>
                        <h3 className="font-display text-base font-bold tracking-tight text-ink">{perk.title}</h3>
                        <p className="mt-1 text-sm leading-relaxed text-ink-muted">{perk.body}</p>
                      </div>
                    </div>
                  </Reveal>
                );
              })}
            </div>

            <div className="rounded-2xl border border-dashed border-ink/25 bg-surface/60 p-5">
              <p className="flex items-center gap-2 font-display text-base font-bold tracking-tight text-ink">
                <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
                Questions before applying?
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                Read our{" "}
                <Link href="/terms" className="font-medium text-primary underline-offset-4 hover:underline">
                  seller terms
                </Link>{" "}
                or{" "}
                <Link href="/contact" className="font-medium text-primary underline-offset-4 hover:underline">
                  contact the team
                </Link>
                . We usually reply within one business day.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
