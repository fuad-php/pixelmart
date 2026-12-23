"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, Eye, EyeOff, TriangleAlert, UserPlus, X } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { authClient, useSession } from "@/lib/auth-client";
import { clearTokenCache } from "@/lib/api";
import { roleDashboard } from "@/lib/format";
import { cn, getErrorMessage, passwordChecks, safeRedirectPath } from "@/lib/utils";
import { PixelMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { FieldError, FieldHint, Input, Label } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

const schema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(60, "Name is too long"),
    email: z.email("Enter a valid email address"),
    image: z.union([z.literal(""), z.url("Profile photo must be a valid URL (https://…)")]),
    password: z
      .string()
      .min(6, "Password must be at least 6 characters")
      .regex(/[A-Z]/, "Password needs at least one uppercase letter")
      .regex(/[a-z]/, "Password needs at least one lowercase letter"),
    confirmPassword: z.string().min(1, "Confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

type Field = "name" | "email" | "image" | "password" | "confirmPassword";
type Errors = Partial<Record<Field, string>>;

const googleEnabled = process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === "true";

function PasswordRule({ ok, label }: { ok: boolean; label: string }) {
  return (
    <li className={cn("flex items-center gap-1.5 text-xs", ok ? "text-success" : "text-ink-muted")}>
      {ok ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <X className="h-3.5 w-3.5" aria-hidden="true" />}
      {label}
    </li>
  );
}

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect");
  const { data: session, isPending } = useSession();
  const role = (session?.user as { role?: string | null } | undefined)?.role;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [image, setImage] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const target = safeRedirectPath(redirectParam, roleDashboard(role));
  const checks = passwordChecks(password);
  const matches = password.length > 0 && password === confirmPassword;

  useEffect(() => {
    if (!isPending && session?.user) {
      router.replace(target);
    }
  }, [isPending, session, router, target]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");
    const parsed = schema.safeParse({
      name: name.trim(),
      email: email.trim(),
      image: image.trim(),
      password,
      confirmPassword,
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
      const result = await authClient.signUp.email({
        name: parsed.data.name,
        email: parsed.data.email,
        password: parsed.data.password,
        ...(parsed.data.image ? { image: parsed.data.image } : {}),
      });
      if (result.error) {
        const message = result.error.message || "We could not create your account. Please try again.";
        setFormError(message);
        toast.error("Registration failed", { description: message });
        return;
      }
      clearTokenCache();
      const newRole = (result.data?.user as { role?: string | null } | undefined)?.role || "buyer";
      toast.success("Welcome to PixelMart!", {
        description: "Your buyer account is ready. Let's find something to build.",
      });
      router.replace(safeRedirectPath(redirectParam, roleDashboard(newRole)));
      router.refresh();
    } catch (error) {
      const message = getErrorMessage(error, "We could not create your account. Please try again.");
      setFormError(message);
      toast.error("Registration failed", { description: message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setGoogleLoading(true);
    try {
      await authClient.signIn.social({ provider: "google", callbackURL: safeRedirectPath(redirectParam, "/dashboard") });
    } catch (error) {
      toast.error("Google sign-up unavailable", { description: getErrorMessage(error) });
      setGoogleLoading(false);
    }
  };

  if (isPending) {
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-72" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
      </div>
    );
  }

  if (session?.user) {
    return (
      <div className="flex flex-col items-center gap-3 py-10 text-center">
        <PixelMark size={40} />
        <p className="text-sm text-ink-muted">You are already signed in. Taking you to your dashboard…</p>
      </div>
    );
  }

  const loginHref = redirectParam ? `/login?redirect=${encodeURIComponent(redirectParam)}` : "/login";

  return (
    <div>
      <p className="eyebrow flex items-center gap-2 text-primary">
        <span className="inline-flex gap-0.5" aria-hidden="true">
          <span className="h-2 w-2 bg-primary" />
          <span className="h-2 w-2 bg-lime" />
        </span>
        Create your account
      </p>
      <h1 className="display-2 mt-3 text-ink">Join PixelMart</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-ink-muted">
        Start as a buyer — save products, check out securely and download instantly. You can apply to sell any time.
      </p>

      <div className="mt-7 rounded-2xl border border-line bg-surface p-5 shadow-soft sm:p-6">
        {formError ? (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-3 text-sm font-medium text-danger"
          >
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="leading-relaxed">{formError}</span>
          </div>
        ) : null}

        {googleEnabled ? (
          <>
            <Button variant="secondary" size="md" className="w-full" loading={googleLoading} onClick={handleGoogle}>
              Continue with Google
            </Button>
            <div className="my-5 flex items-center gap-3" aria-hidden="true">
              <span className="h-px flex-1 bg-line" />
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">or</span>
              <span className="h-px flex-1 bg-line" />
            </div>
          </>
        ) : null}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <Label htmlFor="register-name">Full name</Label>
            <Input
              id="register-name"
              name="name"
              autoComplete="name"
              placeholder="Ada Lovelace"
              value={name}
              onChange={(event) => setName(event.target.value)}
              aria-invalid={errors.name ? true : undefined}
              disabled={submitting}
            />
            <FieldError message={errors.name} />
          </div>

          <div>
            <Label htmlFor="register-email">Email address</Label>
            <Input
              id="register-email"
              type="email"
              name="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={errors.email ? true : undefined}
              disabled={submitting}
            />
            <FieldError message={errors.email} />
          </div>

          <div>
            <Label htmlFor="register-image">
              Profile photo URL <span className="font-normal text-ink-muted">(optional)</span>
            </Label>
            <Input
              id="register-image"
              type="url"
              name="image"
              inputMode="url"
              placeholder="https://example.com/avatar.jpg"
              value={image}
              onChange={(event) => setImage(event.target.value)}
              aria-invalid={errors.image ? true : undefined}
              disabled={submitting}
            />
            <FieldError message={errors.image} />
            <FieldHint>Paste a link to a square image. You can change it later from your profile.</FieldHint>
          </div>

          <div>
            <Label htmlFor="register-password">Password</Label>
            <div className="relative">
              <Input
                id="register-password"
                type={showPassword ? "text" : "password"}
                name="new-password"
                autoComplete="new-password"
                placeholder="At least 6 characters"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                aria-invalid={errors.password ? true : undefined}
                aria-describedby="register-password-rules"
                disabled={submitting}
                className="pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-1.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-paper hover:text-ink"
              >
                {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
              </button>
            </div>
            <FieldError message={errors.password} />
            <ul id="register-password-rules" className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5" aria-label="Password requirements">
              <PasswordRule ok={checks.length} label="6+ characters" />
              <PasswordRule ok={checks.upper} label="One uppercase letter" />
              <PasswordRule ok={checks.lower} label="One lowercase letter" />
            </ul>
          </div>

          <div>
            <Label htmlFor="register-confirm">Confirm password</Label>
            <Input
              id="register-confirm"
              type={showPassword ? "text" : "password"}
              name="confirm-password"
              autoComplete="new-password"
              placeholder="Repeat your password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              aria-invalid={errors.confirmPassword ? true : undefined}
              disabled={submitting}
            />
            {confirmPassword.length > 0 && !errors.confirmPassword ? (
              <p className={cn("mt-1.5 text-xs font-medium", matches ? "text-success" : "text-ink-muted")}>
                {matches ? "Passwords match" : "Passwords do not match yet"}
              </p>
            ) : null}
            <FieldError message={errors.confirmPassword} />
          </div>

          <Button type="submit" variant="primary" size="lg" className="w-full" loading={submitting}>
            {!submitting ? <UserPlus className="h-4 w-4" aria-hidden="true" /> : null}
            Create buyer account
          </Button>
          <p className="text-center text-xs leading-relaxed text-ink-muted">
            By creating an account you agree to our{" "}
            <Link href="/terms" className="font-medium text-primary underline-offset-4 hover:underline">
              Terms
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="font-medium text-primary underline-offset-4 hover:underline">
              Privacy Policy
            </Link>
            .
          </p>
        </form>

        <p className="mt-5 border-t border-line pt-5 text-center text-sm text-ink-muted">
          Already have an account?{" "}
          <Link href={loginHref} className="font-semibold text-primary underline-offset-4 hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4" aria-busy="true">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-72" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
        </div>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}
