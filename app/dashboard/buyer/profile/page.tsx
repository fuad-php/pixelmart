"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  Heart,
  ImageIcon,
  LockKeyhole,
  Mail,
  Save,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import type { Me } from "@/lib/types";
import { api } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { formatDate } from "@/lib/format";
import { isValidUrl } from "@/lib/utils";
import { DashboardHeading } from "@/components/dashboard/page-heading";
import { DashboardError, Panel } from "@/components/dashboard/feedback";
import { Avatar } from "@/components/shared/avatar";
import { VerifiedBadge } from "@/components/shared/verified-badge";
import { StatusBadge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { FieldError, FieldHint, Input, Label, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

const profileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(60, "Name is too long"),
  image: z
    .string()
    .trim()
    .refine((value) => value === "" || isValidUrl(value), "Enter a valid image URL (https://…) or leave it blank"),
  phone: z
    .string()
    .trim()
    .max(24, "Phone number is too long")
    .regex(/^[+()\-\s\d]*$/, "Phone number can only contain digits, spaces and + ( ) -"),
  bio: z.string().trim().max(600, "Bio must be 600 characters or fewer"),
});

type ProfileErrors = Partial<Record<"name" | "image" | "phone" | "bio", string>>;

interface ProfileForm {
  name: string;
  image: string;
  phone: string;
  bio: string;
}

const toForm = (profile: Me): ProfileForm => ({
  name: profile.name || "",
  image: profile.image || "",
  phone: profile.phone || "",
  bio: profile.bio || "",
});

function ProfileSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading profile">
      <div className="space-y-2">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="card-base space-y-4 p-5">
          <div className="flex items-center gap-4">
            <Skeleton className="h-16 w-16 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-56" />
            </div>
          </div>
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="space-y-1.5">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-11 w-full rounded-[10px]" />
            </div>
          ))}
        </div>
        <div className="card-base space-y-3 p-5">
          <Skeleton className="h-5 w-32" />
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} className="h-8 w-full" />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function BuyerProfilePage() {
  const { refetch } = useSession();

  const [profile, setProfile] = useState<Me | null>(null);
  const [form, setForm] = useState<ProfileForm>({ name: "", image: "", phone: "", bio: "" });
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get<Me>("/api/users/me");
      setProfile(data);
      setForm(toForm(data));
    } catch (err) {
      setError(err instanceof Error ? err.message : "");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const dirty = useMemo(() => {
    if (!profile) return false;
    const initial = toForm(profile);
    return (
      form.name.trim() !== initial.name.trim() ||
      form.image.trim() !== initial.image.trim() ||
      form.phone.trim() !== initial.phone.trim() ||
      form.bio.trim() !== initial.bio.trim()
    );
  }, [form, profile]);

  const setField = <K extends keyof ProfileForm>(key: K, value: ProfileForm[K]) => {
    setForm((previous) => ({ ...previous, [key]: value }));
    if (errors[key]) setErrors((previous) => ({ ...previous, [key]: undefined }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const candidate = {
      name: form.name.trim(),
      image: form.image.trim(),
      phone: form.phone.trim(),
      bio: form.bio.trim(),
    };
    const parsed = profileSchema.safeParse(candidate);
    if (!parsed.success) {
      const next: ProfileErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as keyof ProfileErrors;
        if (field && !next[field]) next[field] = issue.message;
      }
      setErrors(next);
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      // Only the four permitted fields are sent — email, role and status are read-only.
      const { data } = await api.patch<Me>("/api/users/me", {
        name: parsed.data.name,
        image: parsed.data.image,
        phone: parsed.data.phone,
        bio: parsed.data.bio,
      });
      setProfile(data);
      setForm(toForm(data));
      toast.success("Profile updated", { description: "Your changes are live across PixelMart." });
      // Refresh the Better Auth session so the navbar shows the new name/avatar immediately.
      void Promise.resolve(refetch?.()).catch(() => undefined);
    } catch (err) {
      const message = err instanceof Error ? err.message : "We could not save your profile.";
      toast.error("Profile not saved", { description: message });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    if (!profile) return;
    setForm(toForm(profile));
    setErrors({});
  };

  if (loading && !profile) return <ProfileSkeleton />;

  if (error && !profile) {
    return (
      <div className="space-y-6">
        <DashboardHeading title="Profile" description="Manage your personal details and see how your account is set up." />
        <DashboardError
          title="We couldn't load your profile"
          message={error}
          onRetry={() => setReloadKey((value) => value + 1)}
          retrying={loading}
        />
      </div>
    );
  }

  if (!profile) return null;

  const previewImage = form.image.trim() && isValidUrl(form.image.trim()) ? form.image.trim() : null;

  return (
    <div className="space-y-6">
      <DashboardHeading
        title="Profile"
        description="Manage your personal details and see how your account is set up. Your email, role and account status are managed by PixelMart."
        actions={
          <Link href="/dashboard/buyer" className={buttonVariants({ variant: "secondary", size: "md" })}>
            Back to overview
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* Edit form */}
        <form onSubmit={handleSubmit} noValidate className="card-base overflow-hidden">
          <div className="flex flex-col gap-4 border-b border-line bg-paper/60 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex min-w-0 items-center gap-4">
              <Avatar name={form.name || profile.name} src={previewImage} size="lg" />
              <div className="min-w-0">
                <p className="truncate font-display text-lg font-bold tracking-tight text-ink">
                  {form.name.trim() || profile.name}
                </p>
                <p className="truncate text-sm text-ink-muted">{profile.email}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <StatusBadge status={profile.role} />
                  {profile.verified ? <VerifiedBadge label="Verified buyer" /> : null}
                </div>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-ink/10 bg-surface px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted sm:self-auto">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
              Member since {formatDate(profile.createdAt)}
            </span>
          </div>

          <div className="space-y-5 px-5 py-6 sm:px-6">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <Label htmlFor="profile-name">Full name</Label>
                <Input
                  id="profile-name"
                  name="name"
                  autoComplete="name"
                  value={form.name}
                  onChange={(event) => setField("name", event.target.value)}
                  maxLength={60}
                  disabled={saving}
                  aria-invalid={errors.name ? true : undefined}
                  placeholder="Your display name"
                />
                <FieldError message={errors.name} />
              </div>
              <div>
                <Label htmlFor="profile-email">Email address</Label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                    aria-hidden="true"
                  />
                  <Input
                    id="profile-email"
                    name="email"
                    type="email"
                    value={profile.email}
                    readOnly
                    disabled
                    className="pl-10 font-mono text-sm"
                  />
                </div>
                <FieldHint>Email is used to sign in and can&apos;t be changed here.</FieldHint>
              </div>
            </div>

            <div>
              <Label htmlFor="profile-image">Profile photo URL</Label>
              <div className="relative">
                <ImageIcon
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <Input
                  id="profile-image"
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
              <FieldHint>Paste a link to a square image (JPG, PNG or WebP). Leave blank to use your initials.</FieldHint>
            </div>

            <div>
              <Label htmlFor="profile-phone">Phone number</Label>
              <Input
                id="profile-phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                placeholder="+1 (555) 010-2030"
                value={form.phone}
                onChange={(event) => setField("phone", event.target.value)}
                maxLength={24}
                disabled={saving}
                aria-invalid={errors.phone ? true : undefined}
                className="font-mono sm:max-w-xs"
              />
              <FieldError message={errors.phone} />
              <FieldHint>Optional — only shared with support if there&apos;s an issue with an order.</FieldHint>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="profile-bio">Bio</Label>
                <span className="mb-1.5 font-mono text-[10px] text-ink-muted">{form.bio.length}/600</span>
              </div>
              <Textarea
                id="profile-bio"
                name="bio"
                rows={4}
                placeholder="Tell creators and the community a little about yourself — what you build, design or study."
                value={form.bio}
                onChange={(event) => setField("bio", event.target.value)}
                maxLength={600}
                disabled={saving}
                aria-invalid={errors.bio ? true : undefined}
              />
              <FieldError message={errors.bio} />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line pt-5">
              {dirty ? (
                <span className="mr-auto font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-warning">
                  Unsaved changes
                </span>
              ) : null}
              <Button variant="ghost" size="md" onClick={handleReset} disabled={saving || !dirty}>
                Reset
              </Button>
              <Button type="submit" variant="primary" size="md" loading={saving} disabled={!dirty}>
                {!saving ? <Save className="h-4 w-4" aria-hidden="true" /> : null}
                Save changes
              </Button>
            </div>
          </div>
        </form>

        {/* Side column */}
        <div className="space-y-6">
          <Panel title="Account" description="Managed by PixelMart and read-only here.">
            <dl className="space-y-0 text-sm">
              <div className="flex items-center justify-between gap-3 border-b border-line py-2.5">
                <dt className="flex items-center gap-2 text-ink-muted">
                  <UserRound className="h-4 w-4" aria-hidden="true" />
                  Role
                </dt>
                <dd>
                  <StatusBadge status={profile.role} />
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 border-b border-line py-2.5">
                <dt className="flex items-center gap-2 text-ink-muted">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  Account status
                </dt>
                <dd>
                  <StatusBadge status={profile.status} />
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 border-b border-line py-2.5">
                <dt className="flex items-center gap-2 text-ink-muted">
                  <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                  Verified seller
                </dt>
                <dd>
                  {profile.verified ? <VerifiedBadge /> : <span className="font-mono text-xs text-ink-muted">Not verified</span>}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="flex items-center gap-2 text-ink-muted">
                  <Heart className="h-4 w-4" aria-hidden="true" />
                  Wishlist
                </dt>
                <dd className="font-mono text-sm font-semibold text-ink">{profile.wishlistCount} saved</dd>
              </div>
            </dl>
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-ink/10 bg-paper px-3.5 py-3 text-xs leading-relaxed text-ink-muted">
              <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-ink" aria-hidden="true" />
              <span>
                Your role can&apos;t be changed from this page. Buyers become sellers only after an admin approves a
                seller application.
              </span>
            </div>
            <Link
              href="/become-a-seller"
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline"
            >
              Want to sell on PixelMart?
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Panel>

          <div className="relative overflow-hidden rounded-2xl border border-ink bg-ink p-5 text-paper shadow-hard">
            <div className="pixel-grid-dark pointer-events-none absolute inset-0" aria-hidden="true" />
            <div className="relative">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-lime/40 bg-lime text-ink">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="mt-3 font-display text-lg font-bold leading-tight tracking-tight">Your reviews use this name</p>
              <p className="mt-1.5 text-sm leading-relaxed text-paper/65">
                Reviews you publish are shown with your display name and photo. Update them here and your new name
                appears on future reviews.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href="/dashboard/buyer/reviews" className={buttonVariants({ variant: "lime", size: "sm" })}>
                  My reviews
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link href="/dashboard/buyer/purchases" className="inline-flex h-9 items-center rounded-[10px] border border-paper/25 px-3.5 text-sm font-semibold text-paper transition-colors hover:border-lime hover:text-lime">
                  Purchases
                </Link>
              </div>
            </div>
          </div>

          <p className="px-1 text-xs leading-relaxed text-ink-muted">
            Need a copy of your receipts or a tax invoice? Open any order in{" "}
            <Link href="/dashboard/buyer/purchases" className="font-medium text-primary underline-offset-4 hover:underline">
              purchases
            </Link>{" "}
            for the full payment breakdown, or{" "}
            <Link href="/contact" className="font-medium text-primary underline-offset-4 hover:underline">
              contact support
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
