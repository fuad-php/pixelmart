"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, LockKeyhole, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { authClient, useSession } from "@/lib/auth-client";
import { clearTokenCache } from "@/lib/api";
import { DEMO_ACCOUNTS } from "@/lib/constants";
import { roleDashboard } from "@/lib/format";
import { getErrorMessage, safeRedirectPath } from "@/lib/utils";
import { PixelMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

const schema = z.object({
  email: z.email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password"),
});

type Errors = Partial<Record<"email" | "password", string>>;

const googleEnabled = process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === "true";

function GoogleButton({ callbackURL, label }: { callbackURL: string; label: string }) {
  const [loading, setLoading] = useState(false);

  if (!googleEnabled) return null;

  const handleClick = async () => {
    setLoading(true);
    try {
      await authClient.signIn.social({ provider: "google", callbackURL });
    } catch (error) {
      toast.error("Google sign-in unavailable", { description: getErrorMessage(error) });
      setLoading(false);
    }
  };

  return (
    <>
      <Button variant="secondary" size="md" className="w-full" loading={loading} onClick={handleClick}>
      {!loading ? (
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
          <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z" />
          <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.71-4.93H1.28v3.09A12 12 0 0 0 12 24Z" />
          <path fill="#FBBC05" d="M5.29 14.32a7.19 7.19 0 0 1 0-4.63V6.6H1.28a12 12 0 0 0 0 10.8l4.01-3.08Z" />
          <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.6l4.01 3.09C6.23 6.85 8.88 4.75 12 4.75Z" />
        </svg>
      ) : null}
      {label}
      </Button>
      <div className="my-5 flex items-center gap-3" aria-hidden="true">
        <span className="h-px flex-1 bg-line" />
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">or</span>
        <span className="h-px flex-1 bg-line" />
      </div>
    </>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect");
  const { data: session, isPending } = useSession();
  const role = (session?.user as { role?: string | null } | undefined)?.role;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const target = safeRedirectPath(redirectParam, roleDashboard(role));

  // Already signed in? Skip the form.
  useEffect(() => {
    if (!isPending && session?.user) {
      router.replace(target);
    }
  }, [isPending, session, router, target]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");
    const parsed = schema.safeParse({ email: email.trim(), password });
    if (!parsed.success) {
      const next: Errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof Errors;
        if (!next[key]) next[key] = issue.message;
      }
      setErrors(next);
      toast.error("Please fix the highlighted fields.");
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const result = await authClient.signIn.email({ email: parsed.data.email, password: parsed.data.password });
      if (result.error) {
        const message = result.error.message || "We could not sign you in. Check your email and password.";
        setFormError(message);
        toast.error("Sign-in failed", { description: message });
        return;
      }
      clearTokenCache();
      const signedInRole = (result.data?.user as { role?: string | null } | undefined)?.role;
      toast.success("Welcome back!", { description: "You are signed in." });
      router.replace(safeRedirectPath(redirectParam, roleDashboard(signedInRole)));
      router.refresh();
    } catch (error) {
      const message = getErrorMessage(error, "We could not sign you in. Please try again.");
      setFormError(message);
      toast.error("Sign-in failed", { description: message });
    } finally {
      setSubmitting(false);
    }
  };

  if (isPending) {
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-8 w-48" />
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

  const registerHref = redirectParam ? `/register?redirect=${encodeURIComponent(redirectParam)}` : "/register";
  const callbackURL = target;

  return (
    <div>
      <p className="eyebrow flex items-center gap-2 text-primary">
        <span className="inline-flex gap-0.5" aria-hidden="true">
          <span className="h-2 w-2 bg-primary" />
          <span className="h-2 w-2 bg-lime" />
        </span>
        Welcome back
      </p>
      <h1 className="display-2 mt-3 text-ink">Log in to PixelMart</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-ink-muted">
        Pick up where you left off — your library, downloads and dashboards are waiting.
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

        <GoogleButton callbackURL={callbackURL} label="Continue with Google" />

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <Label htmlFor="login-email">Email address</Label>
            <Input
              id="login-email"
              type="email"
              name="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? "login-email-error" : undefined}
              disabled={submitting}
            />
            <div id="login-email-error">
              <FieldError message={errors.email} />
            </div>
          </div>

          <div>
            <Label htmlFor="login-password">Password</Label>
            <div className="relative">
              <Input
                id="login-password"
                type={showPassword ? "text" : "password"}
                name="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                aria-invalid={errors.password ? true : undefined}
                aria-describedby={errors.password ? "login-password-error" : undefined}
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
            <div id="login-password-error">
              <FieldError message={errors.password} />
            </div>
          </div>

          <Button type="submit" variant="primary" size="lg" className="w-full" loading={submitting}>
            {!submitting ? <LockKeyhole className="h-4 w-4" aria-hidden="true" /> : null}
            Log in
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-ink-muted">
          New to PixelMart?{" "}
          <Link href={registerHref} className="font-semibold text-primary underline-offset-4 hover:underline">
            Create an account
          </Link>
        </p>
      </div>

      {/* Demo accounts */}
      <div className="mt-6 rounded-2xl border border-dashed border-ink/25 bg-surface/60 p-4">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
          Demo accounts — tap to fill
        </p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {DEMO_ACCOUNTS.map((account) => (
            <button
              key={account.label}
              type="button"
              onClick={() => {
                setEmail(account.email);
                setPassword(account.password);
                setErrors({});
                setFormError("");
              }}
              className="rounded-[10px] border border-ink/15 bg-paper px-2 py-2 text-center transition-colors hover:border-ink hover:bg-lime"
            >
              <span className="block text-sm font-semibold text-ink">{account.label}</span>
              <span className="mt-0.5 block truncate font-mono text-[10px] text-ink-muted">{account.email}</span>
            </button>
          ))}
        </div>
        <p className="mt-2.5 text-[11px] leading-relaxed text-ink-muted">
          Passwords: <span className="font-mono">Buyer@123</span>, <span className="font-mono">Seller@123</span>,{" "}
          <span className="font-mono">Admin@123</span>.
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4" aria-busy="true">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-72" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
