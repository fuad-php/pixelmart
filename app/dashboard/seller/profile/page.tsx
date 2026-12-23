"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  ExternalLink,
  ImageIcon,
  Link2,
  Phone,
  Save,
  Store,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import type { Me, SellerProfilePayload } from "@/lib/types";
import { ApiError, api } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { formatNumber, formatUsd } from "@/lib/format";
import { cn, getErrorMessage, isValidUrl } from "@/lib/utils";
import { DashboardHeading } from "@/components/dashboard/page-heading";
import { DashboardError, Panel, Thumb } from "@/components/dashboard/feedback";
import { Avatar } from "@/components/shared/avatar";
import { RatingStars } from "@/components/shared/rating-stars";
import { VerifiedBadge } from "@/components/shared/verified-badge";
import { StatusBadge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { FieldError, FieldHint, Input, Label, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

interface ProfileForm {
  name: string;
  image: string;
  bio: string;
  storeName: string;
  storeDescription: string;
  contactPhone: string;
  portfolioUrl: string;
}

type FieldKey = keyof ProfileForm;
type ProfileErrors = Partial<Record<FieldKey, string>>;

const FIELD_ORDER: FieldKey[] = [
  "storeName",
  "storeDescription",
  "contactPhone",
  "portfolioUrl",
  "name",
  "image",
  "bio",
];

const toForm = (profile: Me): ProfileForm => ({
  name: profile.name || "",
  image: profile.image || "",
  bio: profile.bio || "",
  storeName: profile.store?.name || "",
  storeDescription: profile.store?.description || "",
  contactPhone: profile.store?.contactPhone || "",
  portfolioUrl: profile.store?.portfolioUrl || "",
});

const PHONE_RE = /^[+()\-\s\d]*$/;

/** Validates a single field; unchanged blank store fields are allowed to stay as-is. */
const validateField = (key: FieldKey, raw: string): string | undefined => {
  const value = raw.trim();
  switch (key) {
    case "name":
      if (value.length < 2) return "Name must be at least 2 characters.";
      if (value.length > 60) return "Name must be 60 characters or fewer.";
      return undefined;
    case "image":
      if (value !== "" && !isValidUrl(value)) return "Enter a valid image URL (https://…) or leave it blank.";
      return undefined;
    case "bio":
      if (value.length > 600) return "Bio must be 600 characters or fewer.";
      return undefined;
    case "storeName":
      if (value.length < 3) return "Store name must be at least 3 characters.";
      if (value.length > 80) return "Store name must be 80 characters or fewer.";
      return undefined;
    case "storeDescription":
      if (value.length < 10) return "Store description must be at least 10 characters.";
      if (value.length > 600) return "Store description must be 600 characters or fewer.";
      return undefined;
    case "contactPhone":
      if (value.length > 24) return "Phone number is too long.";
      if (!PHONE_RE.test(value)) return "Phone number can only contain digits, spaces and + ( ) -";
      return undefined;
    case "portfolioUrl":
      if (value !== "" && !isValidUrl(value)) return "Enter a valid URL starting with http:// or https://.";
      return undefined;
    default:
      return undefined;
  }
};

function ProfileSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading store profile">
      <div className="space-y-2">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-4 w-[30rem] max-w-full" />
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          {[0, 1].map((index) => (
            <div key={index} className="card-base space-y-4 p-6">
              <Skeleton className="h-6 w-44" />
              {[0, 1, 2].map((row) => (
                <div key={row} className="space-y-1.5">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-11 w-full rounded-[10px]" />
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="space-y-6">
          <div className="card-base space-y-3 p-5">
            <Skeleton className="h-16 w-16 rounded-full" />
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-11 w-full rounded-[10px]" />
          </div>
          <div className="card-base space-y-3 p-5">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-4 w-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SellerProfilePage() {
  const { refetch } = useSession();

  const [data, setData] = useState<SellerProfilePayload | null>(null);
  const [form, setForm] = useState<ProfileForm>({
    name: "",
    image: "",
    bio: "",
    storeName: "",
    storeDescription: "",
    contactPhone: "",
    portfolioUrl: "",
  });
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data: payload } = await api.get<SellerProfilePayload>("/api/seller/profile");
      setData(payload);
      setForm(toForm(payload.profile));
    } catch (err) {
      setError(getErrorMessage(err, "We could not load your store profile."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const initialForm = useMemo(() => (data ? toForm(data.profile) : null), [data]);

  const changedFields = useMemo<FieldKey[]>(() => {
    if (!initialForm) return [];
    return FIELD_ORDER.filter((key) => form[key].trim() !== initialForm[key].trim());
  }, [form, initialForm]);

  const dirty = changedFields.length > 0;

  const setField = (key: FieldKey, value: string) => {
    setForm((previous) => ({ ...previous, [key]: value }));
    if (errors[key]) setErrors((previous) => ({ ...previous, [key]: undefined }));
  };

  const handleReset = () => {
    if (!initialForm) return;
    setForm(initialForm);
    setErrors({});
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!data || !initialForm) return;

    const nextErrors: ProfileErrors = {};
    for (const key of changedFields) {
      const message = validateField(key, form[key]);
      if (message) nextErrors[key] = message;
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      const first = FIELD_ORDER.find((key) => nextErrors[key]);
      if (first) {
        const element = document.querySelector<HTMLElement>(`[data-field="${first}"]`);
        element?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return;
    }
    if (changedFields.length === 0) return;

    // Send only the fields that changed, so untouched store fields never trip validation.
    const payload: Partial<Record<FieldKey, string>> = {};
    for (const key of changedFields) payload[key] = form[key].trim();

    setSaving(true);
    try {
      const { data: updated } = await api.patch<Me>("/api/seller/profile", payload);
      setData((previous) =>
        previous
          ? {
              ...previous,
              profile: updated,
              stats: {
                ...previous.stats,
                totalSales: previous.stats.totalSales,
              },
            }
          : previous,
      );
      setForm(toForm(updated));
      setErrors({});
      toast.success("Store profile updated", { description: "Your storefront and product listings now show the new details." });
      // Refresh the Better Auth session so the navbar reflects the new name/photo.
      void Promise.resolve(refetch?.()).catch(() => undefined);
    } catch (err) {
      const message = getErrorMessage(err, "We could not save your store profile.");
      if (err instanceof ApiError && err.errors?.length) {
        const mapped: ProfileErrors = {};
        for (const issue of err.errors) {
          const key = issue.field.split(".")[0] as FieldKey;
          if (FIELD_ORDER.includes(key) && !mapped[key]) mapped[key] = issue.message;
        }
        setErrors(mapped);
      }
      toast.error("Store profile not saved", { description: message });
    } finally {
      setSaving(false);
    }
  };

  if (loading && !data) return <ProfileSkeleton />;

  if (error && !data) {
    return (
      <div className="space-y-6">
        <DashboardHeading
          title="Store profile"
          description="Shape how buyers see your storefront, and keep your public creator page up to date."
        />
        <DashboardError
          title="We couldn't load your store profile"
          message={error}
          onRetry={() => setReloadKey((value) => value + 1)}
          retrying={loading}
        />
      </div>
    );
  }

  if (!data) return null;

  const { profile, approvedProducts, stats } = data;
  const verificationStatus = profile.verification?.status || "none";
  const previewImage = form.image.trim() && isValidUrl(form.image.trim()) ? form.image.trim() : null;
  const previewStoreName = form.storeName.trim() || profile.store?.name || profile.name;
  const previewDescription = form.storeDescription.trim() || profile.store?.description || profile.bio || "";
  const previewBio = form.bio.trim() || profile.bio || "";

  return (
    <div className="space-y-6">
      <DashboardHeading
        title="Store profile"
        description="Shape how buyers see your storefront, and keep your public creator page up to date. Changes to your store name and display name are reflected on your product listings."
        actions={
          <>
            <Link href={`/creators/${profile.id}`} className={buttonVariants({ variant: "secondary", size: "md" })}>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              View storefront
            </Link>
            <Link href="/dashboard/seller/verification" className={buttonVariants({ variant: "primary", size: "md" })}>
              <BadgeCheck className="h-4 w-4" aria-hidden="true" />
              {verificationStatus === "approved"
                ? "Verified seller"
                : verificationStatus === "pending"
                  ? "Verification pending"
                  : "Get verified"}
            </Link>
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* ── Edit form ─────────────────────────────────────────────── */}
        <form onSubmit={handleSubmit} noValidate className="min-w-0 space-y-6">
          {/* Storefront */}
          <section className="card-base overflow-hidden" aria-labelledby="storefront-section">
            <div className="flex items-center gap-3 border-b border-line bg-paper/60 px-5 py-4 sm:px-6">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-ink/15 bg-surface text-ink">
                <Store className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <div>
                <h2 id="storefront-section" className="font-display text-lg font-bold tracking-tight text-ink">
                  Storefront
                </h2>
                <p className="text-sm text-ink-muted">Shown on your creator page and next to every product you sell.</p>
              </div>
            </div>

            <div className="space-y-5 px-5 py-6 sm:px-6">
              <div data-field="storeName">
                <Label htmlFor="seller-store-name">Store name</Label>
                <Input
                  id="seller-store-name"
                  name="storeName"
                  placeholder="e.g. Northwind Studio"
                  value={form.storeName}
                  onChange={(event) => setField("storeName", event.target.value)}
                  maxLength={80}
                  disabled={saving}
                  aria-invalid={errors.storeName ? true : undefined}
                  autoComplete="organization"
                />
                <FieldError message={errors.storeName} />
                <FieldHint>3–80 characters. This is the brand buyers see on your storefront.</FieldHint>
              </div>

              <div data-field="storeDescription">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="seller-store-description">Store description</Label>
                  <span className="mb-1.5 font-mono text-[10px] text-ink-muted">{form.storeDescription.trim().length}/600</span>
                </div>
                <Textarea
                  id="seller-store-description"
                  name="storeDescription"
                  rows={4}
                  placeholder="What do you make, who is it for, and what can buyers expect from your files?"
                  value={form.storeDescription}
                  onChange={(event) => setField("storeDescription", event.target.value)}
                  maxLength={600}
                  disabled={saving}
                  aria-invalid={errors.storeDescription ? true : undefined}
                />
                <FieldError message={errors.storeDescription} />
                <FieldHint>10–600 characters. A clear, specific description builds trust before the first sale.</FieldHint>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div data-field="contactPhone">
                  <Label htmlFor="seller-contact-phone">Business phone</Label>
                  <div className="relative">
                    <Phone
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                      aria-hidden="true"
                    />
                    <Input
                      id="seller-contact-phone"
                      name="contactPhone"
                      type="tel"
                      autoComplete="tel"
                      placeholder="+1 (555) 010-2030"
                      value={form.contactPhone}
                      onChange={(event) => setField("contactPhone", event.target.value)}
                      maxLength={24}
                      disabled={saving}
                      aria-invalid={errors.contactPhone ? true : undefined}
                      className="pl-10 font-mono"
                    />
                  </div>
                  <FieldError message={errors.contactPhone} />
                  <FieldHint>Optional. Only shared with PixelMart support for order issues.</FieldHint>
                </div>

                <div data-field="portfolioUrl">
                  <Label htmlFor="seller-portfolio-url">Portfolio or website</Label>
                  <div className="relative">
                    <Link2
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                      aria-hidden="true"
                    />
                    <Input
                      id="seller-portfolio-url"
                      name="portfolioUrl"
                      type="url"
                      inputMode="url"
                      autoComplete="url"
                      placeholder="https://yourstudio.com"
                      value={form.portfolioUrl}
                      onChange={(event) => setField("portfolioUrl", event.target.value)}
                      disabled={saving}
                      aria-invalid={errors.portfolioUrl ? true : undefined}
                      className="pl-10"
                    />
                  </div>
                  <FieldError message={errors.portfolioUrl} />
                  <FieldHint>Optional link shown on your creator page.</FieldHint>
                </div>
              </div>
            </div>
          </section>

          {/* About you */}
          <section className="card-base overflow-hidden" aria-labelledby="about-section">
            <div className="flex items-center gap-3 border-b border-line bg-paper/60 px-5 py-4 sm:px-6">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-ink/15 bg-surface text-ink">
                <UserRound className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <div>
                <h2 id="about-section" className="font-display text-lg font-bold tracking-tight text-ink">
                  About you
                </h2>
                <p className="text-sm text-ink-muted">Your personal display name, photo and bio as a creator.</p>
              </div>
            </div>

            <div className="space-y-5 px-5 py-6 sm:px-6">
              <div className="grid gap-5 sm:grid-cols-2">
                <div data-field="name">
                  <Label htmlFor="seller-name">Display name</Label>
                  <Input
                    id="seller-name"
                    name="name"
                    autoComplete="name"
                    placeholder="Your name or studio handle"
                    value={form.name}
                    onChange={(event) => setField("name", event.target.value)}
                    maxLength={60}
                    disabled={saving}
                    aria-invalid={errors.name ? true : undefined}
                  />
                  <FieldError message={errors.name} />
                  <FieldHint>2–60 characters. Shown on your products and reviews.</FieldHint>
                </div>

                <div data-field="image">
                  <Label htmlFor="seller-image">Profile photo URL</Label>
                  <div className="relative">
                    <ImageIcon
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                      aria-hidden="true"
                    />
                    <Input
                      id="seller-image"
                      name="image"
                      type="url"
                      inputMode="url"
                      autoComplete="photo"
                      placeholder="https://example.com/avatar.jpg"
                      value={form.image}
                      onChange={(event) => setField("image", event.target.value)}
                      disabled={saving}
                      aria-invalid={errors.image ? true : undefined}
                      className="pl-10"
                    />
                  </div>
                  <FieldError message={errors.image} />
                  <FieldHint>Square image (JPG, PNG or WebP). Leave blank to use your initials.</FieldHint>
                </div>
              </div>

              <div data-field="bio">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="seller-bio">Short bio</Label>
                  <span className="mb-1.5 font-mono text-[10px] text-ink-muted">{form.bio.trim().length}/600</span>
                </div>
                <Textarea
                  id="seller-bio"
                  name="bio"
                  rows={3}
                  placeholder="A sentence or two about your background and what you love building."
                  value={form.bio}
                  onChange={(event) => setField("bio", event.target.value)}
                  maxLength={600}
                  disabled={saving}
                  aria-invalid={errors.bio ? true : undefined}
                />
                <FieldError message={errors.bio} />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line bg-paper/40 px-5 py-4 sm:px-6">
              {dirty ? (
                <span className="mr-auto font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-warning">
                  Unsaved changes
                </span>
              ) : (
                <span className="mr-auto font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                  All changes saved
                </span>
              )}
              <Button variant="ghost" size="md" onClick={handleReset} disabled={saving || !dirty}>
                Reset
              </Button>
              <Button type="submit" variant="primary" size="md" loading={saving} disabled={!dirty}>
                {!saving ? <Save className="h-4 w-4" aria-hidden="true" /> : null}
                Save changes
              </Button>
            </div>
          </section>
        </form>

        {/* ── Side column ───────────────────────────────────────────── */}
        <aside className="space-y-6">
          {/* Storefront preview */}
          <div className="card-base overflow-hidden">
            <div className="relative h-20 border-b border-ink/10 bg-primary">
              <div className="pixel-grid-dark pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
            </div>
            <div className="-mt-8 px-5 pb-5">
              <Avatar name={previewStoreName} src={previewImage} size="lg" className="ring-4 ring-surface" />
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <h2 className="font-display text-lg font-bold leading-tight tracking-tight text-ink">{previewStoreName}</h2>
                {profile.verified ? <VerifiedBadge label="Verified" /> : null}
              </div>
              <p className="mt-0.5 text-sm text-ink-muted">by {form.name.trim() || profile.name}</p>
              <p className="mt-3 line-clamp-4 whitespace-pre-line text-sm leading-relaxed text-ink-muted">
                {previewDescription || "Add a store description so buyers know what you make."}
              </p>
              {previewBio && previewBio !== previewDescription ? (
                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-ink-muted">{previewBio}</p>
              ) : null}

              <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4">
                <div>
                  <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted">Live products</dt>
                  <dd className="mt-1 font-display text-2xl font-bold leading-none tracking-tight text-ink">
                    {formatNumber(stats.approvedProducts)}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted">Units sold</dt>
                  <dd className="mt-1 font-display text-2xl font-bold leading-none tracking-tight text-ink">
                    {formatNumber(stats.totalSales)}
                  </dd>
                </div>
              </dl>

              <Link
                href={`/creators/${profile.id}`}
                className={cn(buttonVariants({ variant: "secondary", size: "sm" }), "mt-4 w-full")}
              >
                Open public storefront
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Verification */}
          <Panel
            title="Seller verification"
            description="Get the verified badge on your storefront and listings."
            action={<StatusBadge status={verificationStatus} />}
          >
            <p className="text-sm leading-relaxed text-ink-muted">
              {verificationStatus === "approved"
                ? "Your store is verified. The badge appears next to your name and on every approved product."
                : verificationStatus === "pending"
                  ? "Your verification request is being reviewed by an admin. We'll update this badge as soon as it's processed."
                  : verificationStatus === "rejected"
                    ? "Your last verification request wasn't approved. Review the notes and submit updated details."
                    : "Verified sellers send a legal business document for a quick admin check and earn a trust badge."}
            </p>
            <Link
              href="/dashboard/seller/verification"
              className={cn(buttonVariants({ variant: verificationStatus === "approved" ? "secondary" : "primary", size: "sm" }), "mt-4")}
            >
              <BadgeCheck className="h-4 w-4" aria-hidden="true" />
              {verificationStatus === "approved"
                ? "View verification details"
                : verificationStatus === "pending"
                  ? "View request status"
                  : verificationStatus === "rejected"
                    ? "Update & resubmit"
                    : "Start verification"}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Panel>

          {/* Approved products */}
          <Panel
            title="Live on your storefront"
            description="Approved products buyers can see right now."
            action={
              <Link
                href="/dashboard/seller/products"
                className="inline-flex items-center gap-1 text-sm font-semibold text-primary underline-offset-4 hover:underline"
              >
                All
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            }
            bodyClassName="p-0"
          >
            {approvedProducts.length === 0 ? (
              <div className="flex flex-col items-center px-5 py-8 text-center">
                <Building2 className="h-6 w-6 text-ink-muted" aria-hidden="true" />
                <p className="mt-2 font-medium text-ink">Nothing live yet</p>
                <p className="mt-1 max-w-xs text-sm leading-relaxed text-ink-muted">
                  Approved products show up on your storefront. Submit a listing to get started.
                </p>
                <Link
                  href="/dashboard/seller/products/add"
                  className={cn(buttonVariants({ variant: "primary", size: "sm" }), "mt-3")}
                >
                  Add product
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {approvedProducts.slice(0, 5).map((product) => (
                  <li key={product.id} className="flex items-center gap-3 px-5 py-3.5">
                    <Thumb src={product.thumbnail} alt={product.name} className="h-12 w-14" />
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/products/${product.slug}`}
                        className="block truncate font-display text-[14px] font-bold leading-snug tracking-tight text-ink transition-colors hover:text-primary"
                      >
                        {product.name}
                      </Link>
                      <p className="mt-0.5 truncate font-mono text-[11px] text-ink-muted">
                        {product.categoryName} · {formatUsd(product.effectivePrice)}
                      </p>
                      <div className="mt-1">
                        <RatingStars rating={product.ratingAvg} count={product.ratingCount} size="sm" />
                      </div>
                    </div>
                    <span className="shrink-0 text-right font-mono text-[11px] text-ink-muted">
                      {formatNumber(product.totalSales)}
                      <span className="block text-[9px] uppercase tracking-wider">sold</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {approvedProducts.length > 5 ? (
              <p className="border-t border-line bg-paper/60 px-5 py-2.5 text-center font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                +{approvedProducts.length - 5} more on your storefront
              </p>
            ) : null}
          </Panel>
        </aside>
      </div>
    </div>
  );
}
