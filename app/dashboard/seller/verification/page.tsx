"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  Link2,
  Phone,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";
import type { VerificationStatus } from "@/lib/types";
import { ApiError, api } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { getErrorMessage, isValidUrl } from "@/lib/utils";
import { DashboardHeading } from "@/components/dashboard/page-heading";
import { DashboardError, DetailRow, Panel } from "@/components/dashboard/feedback";
import { StatusBadge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { FieldError, FieldHint, Input, Label } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

interface VerificationInfo {
  status: VerificationStatus;
  legalName?: string;
  businessType?: string;
  documentUrl?: string;
  contactPhone?: string;
  submittedAt?: string | null;
  reviewedAt?: string | null;
  rejectionReason?: string;
}

interface VerificationForm {
  legalName: string;
  businessType: string;
  documentUrl: string;
  contactPhone: string;
}

type FieldKey = keyof VerificationForm;
type FormErrors = Partial<Record<FieldKey, string>>;

const PHONE_RE = /^[+()\-\s\d]*$/;

const BUSINESS_TYPES = [
  "Sole proprietorship",
  "LLC",
  "Corporation",
  "Partnership",
  "Registered freelancer",
  "Other",
];

const EMPTY_FORM: VerificationForm = { legalName: "", businessType: "", documentUrl: "", contactPhone: "" };

const validate = (form: VerificationForm): FormErrors => {
  const errors: FormErrors = {};
  const legalName = form.legalName.trim();
  const businessType = form.businessType.trim();
  const documentUrl = form.documentUrl.trim();
  const contactPhone = form.contactPhone.trim();

  if (legalName.length < 3) errors.legalName = "Legal name must be at least 3 characters.";
  else if (legalName.length > 100) errors.legalName = "Legal name must be 100 characters or fewer.";

  if (businessType.length < 2) errors.businessType = "Business type is required.";
  else if (businessType.length > 60) errors.businessType = "Business type must be 60 characters or fewer.";

  if (!documentUrl) errors.documentUrl = "Add a link to your business document.";
  else if (!isValidUrl(documentUrl)) errors.documentUrl = "Enter a valid URL starting with http:// or https://.";

  if (contactPhone.length > 24) errors.contactPhone = "Phone number is too long.";
  else if (!PHONE_RE.test(contactPhone)) errors.contactPhone = "Phone number can only contain digits, spaces and + ( ) -";

  return errors;
};

function VerificationSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading verification status">
      <div className="space-y-2">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-4 w-[30rem] max-w-full" />
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="card-base space-y-4 p-6">
          <Skeleton className="h-6 w-48" />
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="space-y-1.5">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-11 w-full rounded-[10px]" />
            </div>
          ))}
          <Skeleton className="h-11 w-44 rounded-[10px]" />
        </div>
        <div className="card-base space-y-3 p-5">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      </div>
    </div>
  );
}

export default function SellerVerificationPage() {
  const [info, setInfo] = useState<VerificationInfo | null>(null);
  const [form, setForm] = useState<VerificationForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get<VerificationInfo>("/api/seller/verification");
      const next = data || { status: "none" };
      setInfo(next);
      // Prefill the form with the last submission so a rejected seller can edit and resubmit.
      if (next.status !== "approved" && next.status !== "pending") {
        setForm({
          legalName: next.legalName || "",
          businessType: next.businessType || "",
          documentUrl: next.documentUrl || "",
          contactPhone: next.contactPhone || "",
        });
      }
    } catch (err) {
      setError(getErrorMessage(err, "We could not load your verification status."));
    } finally {
      setLoading(false);
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const setField = (key: FieldKey, value: string) => {
    setForm((previous) => ({ ...previous, [key]: value }));
    if (errors[key]) setErrors((previous) => ({ ...previous, [key]: undefined }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      const first = (Object.keys(nextErrors) as FieldKey[])[0];
      const element = document.querySelector<HTMLElement>(`[data-field="${first}"]`);
      element?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post<VerificationInfo>("/api/seller/verification", {
        legalName: form.legalName.trim(),
        businessType: form.businessType.trim(),
        documentUrl: form.documentUrl.trim(),
        contactPhone: form.contactPhone.trim(),
      });
      setInfo(data || { ...info, status: "pending", submittedAt: new Date().toISOString() });
      toast.success("Verification request submitted", {
        description: "An admin will review your document shortly. Your badge updates automatically.",
      });
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "";
      if (code === "ALREADY_VERIFIED" || code === "VERIFICATION_PENDING") {
        toast.info(err instanceof ApiError ? err.message : "Your verification request is already in progress.");
        await load();
        return;
      }
      const message = getErrorMessage(err, "We could not submit your verification request.");
      if (err instanceof ApiError && err.errors?.length) {
        const mapped: FormErrors = {};
        for (const issue of err.errors) {
          const key = issue.field.split(".")[0] as FieldKey;
          if (key in EMPTY_FORM && !mapped[key]) mapped[key] = issue.message;
        }
        if (Object.keys(mapped).length > 0) setErrors(mapped);
      }
      toast.error("Request not submitted", { description: message });
    } finally {
      setSubmitting(false);
    }
  };

  if (!loaded && loading) return <VerificationSkeleton />;

  if (error && !info) {
    return (
      <div className="space-y-6">
        <DashboardHeading
          title="Seller verification"
          description="Submit a legal business document to earn the verified badge on your storefront and products."
        />
        <DashboardError
          title="We couldn't load your verification status"
          message={error}
          onRetry={() => setReloadKey((value) => value + 1)}
          retrying={loading}
        />
      </div>
    );
  }

  if (!info) return null;

  const status: VerificationStatus = info.status || "none";
  const isApproved = status === "approved";
  const isPending = status === "pending";
  const isRejected = status === "rejected";

  return (
    <div className="space-y-6">
      <DashboardHeading
        title="Seller verification"
        description="Submit a legal business document for a quick admin review. Verified sellers get a trust badge on their storefront, product pages and reviews."
        actions={
          <Link href="/dashboard/seller/profile" className={buttonVariants({ variant: "secondary", size: "md" })}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to store profile
          </Link>
        }
      />

      {/* Status banner */}
      {isApproved ? (
        <div className="relative overflow-hidden rounded-2xl border border-ink bg-ink p-6 text-paper shadow-hard">
          <div className="pixel-grid-dark pointer-events-none absolute inset-0" aria-hidden="true" />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-lime/40 bg-lime text-ink">
                <BadgeCheck className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-lime">
                  Verification status · Approved
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold leading-tight tracking-tight">
                  Your store is a verified seller
                </h2>
                <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-paper/65">
                  The verified badge now appears on your creator page and next to every approved product you sell.
                  {info.reviewedAt ? ` Approved on ${formatDateTime(info.reviewedAt)}.` : ""}
                </p>
              </div>
            </div>
            <Link href="/dashboard/seller/profile" className={buttonVariants({ variant: "lime", size: "md" })}>
              View store profile
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      ) : isPending ? (
        <div className="card-base flex flex-col gap-4 border-warning/40 bg-warning/[0.07] p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-warning/30 bg-warning/15 text-warning">
              <Clock className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-warning">
                Verification status · Pending review
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold leading-tight tracking-tight text-ink">
                Your request is in the review queue
              </h2>
              <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-ink-muted">
                An admin is checking the document you submitted
                {info.submittedAt ? ` on ${formatDateTime(info.submittedAt)}` : ""}. You don&apos;t need to do
                anything else — the verified badge appears automatically once approved.
              </p>
            </div>
          </div>
          <Button variant="secondary" size="md" onClick={() => void load()} loading={loading} className="shrink-0">
            {!loading ? <RefreshCw className="h-4 w-4" aria-hidden="true" /> : null}
            Refresh status
          </Button>
        </div>
      ) : isRejected ? (
        <div className="card-base flex flex-col gap-4 border-danger/40 bg-danger/[0.06] p-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-danger/30 bg-danger/10 text-danger">
              <TriangleAlert className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-danger">
                Verification status · Needs changes
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold leading-tight tracking-tight text-ink">
                Your last request wasn&apos;t approved
              </h2>
              <p className="mt-2 rounded-xl border border-danger/25 bg-surface px-3.5 py-2.5 text-sm leading-relaxed text-ink">
                <span className="font-semibold text-danger">Reviewer notes: </span>
                {info.rejectionReason || "No reason was provided. Check your details and submit again."}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                Update the details below and resubmit — there&apos;s no limit on how many times you can apply.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="card-base flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">
                Verification status · Not started
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold leading-tight tracking-tight text-ink">
                Become a verified seller
              </h2>
              <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-ink-muted">
                Send us a link to a legal business document and an admin will review it. It usually takes less than a
                business day and there&apos;s no fee.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* Main column */}
        <div className="min-w-0 space-y-6">
          {isApproved || isPending ? (
            <Panel
              title={isApproved ? "Verified business details" : "Submitted details"}
              description={
                isApproved
                  ? "These details are kept private and only used for seller verification."
                  : "You can review what you sent while the request is being processed."
              }
            >
              <dl>
                <DetailRow label="Legal name">{info.legalName || "—"}</DetailRow>
                <DetailRow label="Business type">{info.businessType || "—"}</DetailRow>
                <DetailRow label="Contact phone">
                  <span className="font-mono text-sm">{info.contactPhone || "—"}</span>
                </DetailRow>
                <DetailRow label="Document">
                  {info.documentUrl ? (
                    <a
                      href={info.documentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-semibold text-primary underline-offset-4 hover:underline"
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      View submitted document
                    </a>
                  ) : (
                    "—"
                  )}
                </DetailRow>
                <DetailRow label="Submitted">{info.submittedAt ? formatDateTime(info.submittedAt) : "—"}</DetailRow>
                <DetailRow label="Reviewed">{info.reviewedAt ? formatDateTime(info.reviewedAt) : "Awaiting review"}</DetailRow>
                <DetailRow label="Status">
                  <StatusBadge status={status} />
                </DetailRow>
              </dl>
              {isApproved ? (
                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-success/25 bg-success/10 px-3.5 py-3 text-sm leading-relaxed text-ink">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                  <span>
                    Your badge is live. It shows next to your name on product pages and your{" "}
                    <Link href="/dashboard/seller/profile" className="font-semibold text-primary underline-offset-4 hover:underline">
                      public storefront
                    </Link>
                    .
                  </span>
                </div>
              ) : null}
            </Panel>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="card-base overflow-hidden">
              <div className="flex items-center gap-3 border-b border-line bg-paper/60 px-5 py-4 sm:px-6">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-ink/15 bg-surface text-ink">
                  <Building2 className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display text-lg font-bold tracking-tight text-ink">
                    {isRejected ? "Update your verification request" : "Verification request"}
                  </h2>
                  <p className="text-sm text-ink-muted">
                    All fields are required unless marked optional. Your details are never shown publicly.
                  </p>
                </div>
              </div>

              <div className="space-y-5 px-5 py-6 sm:px-6">
                <div className="grid gap-5 sm:grid-cols-2">
                  <div data-field="legalName">
                    <Label htmlFor="verification-legal-name">Legal name</Label>
                    <Input
                      id="verification-legal-name"
                      name="legalName"
                      placeholder="As shown on your business document"
                      value={form.legalName}
                      onChange={(event) => setField("legalName", event.target.value)}
                      maxLength={100}
                      disabled={submitting}
                      aria-invalid={errors.legalName ? true : undefined}
                      autoComplete="name"
                    />
                    <FieldError message={errors.legalName} />
                    <FieldHint>3–100 characters.</FieldHint>
                  </div>

                  <div data-field="businessType">
                    <Label htmlFor="verification-business-type">Business type</Label>
                    <Input
                      id="verification-business-type"
                      name="businessType"
                      list="business-type-options"
                      placeholder="e.g. Sole proprietorship"
                      value={form.businessType}
                      onChange={(event) => setField("businessType", event.target.value)}
                      maxLength={60}
                      disabled={submitting}
                      aria-invalid={errors.businessType ? true : undefined}
                      autoComplete="organization-title"
                    />
                    <datalist id="business-type-options">
                      {BUSINESS_TYPES.map((type) => (
                        <option key={type} value={type} />
                      ))}
                    </datalist>
                    <FieldError message={errors.businessType} />
                    <FieldHint>Pick a suggestion or type your own (2–60 characters).</FieldHint>
                  </div>
                </div>

                <div data-field="documentUrl">
                  <Label htmlFor="verification-document">Business document link</Label>
                  <div className="relative">
                    <Link2
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                      aria-hidden="true"
                    />
                    <Input
                      id="verification-document"
                      name="documentUrl"
                      type="url"
                      inputMode="url"
                      placeholder="https://drive.google.com/… or https://your-site.com/business-license.pdf"
                      value={form.documentUrl}
                      onChange={(event) => setField("documentUrl", event.target.value)}
                      disabled={submitting}
                      aria-invalid={errors.documentUrl ? true : undefined}
                      className="pl-10"
                      autoComplete="off"
                    />
                  </div>
                  <FieldError message={errors.documentUrl} />
                  <FieldHint>
                    A shareable link to a business license, registration certificate or tax document. Make sure anyone
                    with the link can view it — admins open it directly.
                  </FieldHint>
                </div>

                <div data-field="contactPhone">
                  <Label htmlFor="verification-phone">
                    Business phone <span className="font-normal text-ink-muted">(optional)</span>
                  </Label>
                  <div className="relative sm:max-w-xs">
                    <Phone
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                      aria-hidden="true"
                    />
                    <Input
                      id="verification-phone"
                      name="contactPhone"
                      type="tel"
                      placeholder="+1 (555) 010-2030"
                      value={form.contactPhone}
                      onChange={(event) => setField("contactPhone", event.target.value)}
                      maxLength={24}
                      disabled={submitting}
                      aria-invalid={errors.contactPhone ? true : undefined}
                      className="pl-10 font-mono"
                      autoComplete="tel"
                    />
                  </div>
                  <FieldError message={errors.contactPhone} />
                  <FieldHint>Only used if an admin needs to clarify something about your document.</FieldHint>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line pt-5">
                  <p className="mr-auto flex items-center gap-1.5 text-xs leading-relaxed text-ink-muted">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    Submitted details are only visible to PixelMart admins.
                  </p>
                  <Link href="/dashboard/seller/profile" className={buttonVariants({ variant: "ghost", size: "md" })}>
                    Cancel
                  </Link>
                  <Button type="submit" variant="primary" size="md" loading={submitting}>
                    {!submitting ? <BadgeCheck className="h-4 w-4" aria-hidden="true" /> : null}
                    {isRejected ? "Resubmit for review" : "Submit for verification"}
                  </Button>
                </div>
              </div>
            </form>
          )}

          {isPending ? (
            <div className="card-base flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm leading-relaxed text-ink-muted">
                Submitted the wrong document? Contact{" "}
                <a
                  href="mailto:support@pixelmart.dev"
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  support@pixelmart.dev
                </a>{" "}
                and an admin can reopen your request.
              </p>
              <Link href="/dashboard/seller/products" className={buttonVariants({ variant: "secondary", size: "sm" })}>
                Back to my products
              </Link>
            </div>
          ) : null}
        </div>

        {/* Side column */}
        <aside className="space-y-6">
          <div className="relative overflow-hidden rounded-2xl border border-ink bg-ink p-5 text-paper shadow-hard">
            <div className="pixel-grid-dark pointer-events-none absolute inset-0" aria-hidden="true" />
            <div className="relative">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-lime/40 bg-lime text-ink">
                <Sparkles className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="mt-3 font-display text-lg font-bold leading-tight tracking-tight">
                Why get verified?
              </p>
              <ul className="mt-3 space-y-2.5 text-sm text-paper/75">
                {[
                  "A verified badge next to your store name and on every product page.",
                  "More trust at checkout — buyers know you're a registered business.",
                  "Your storefront is featured as a verified creator in the marketplace.",
                  "One quick review; the badge stays on your account for good.",
                ].map((benefit) => (
                  <li key={benefit} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-lime" aria-hidden="true" />
                    <span className="leading-relaxed">{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <Panel title="What you'll need" description="Have this ready before you start.">
            <ul className="space-y-3 text-sm leading-relaxed text-ink-muted">
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-ink/15 bg-paper font-mono text-[10px] font-bold text-ink">
                  1
                </span>
                <span>
                  <span className="font-medium text-ink">Legal business name</span> — exactly as it appears on your
                  registration or tax document.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-ink/15 bg-paper font-mono text-[10px] font-bold text-ink">
                  2
                </span>
                <span>
                  <span className="font-medium text-ink">Business type</span> — e.g. sole proprietorship, LLC or
                  registered freelancer.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-ink/15 bg-paper font-mono text-[10px] font-bold text-ink">
                  3
                </span>
                <span>
                  <span className="font-medium text-ink">A shareable document link</span> — a public or link-sharing
                  URL to a license, certificate or tax registration.
                </span>
              </li>
            </ul>
            <p className="mt-4 rounded-xl border border-ink/10 bg-paper px-3.5 py-3 text-xs leading-relaxed text-ink-muted">
              Don&apos;t have a registered business? You can keep selling as an individual creator — verification is
              optional and never required to publish products.
            </p>
          </Panel>
        </aside>
      </div>
    </div>
  );
}
