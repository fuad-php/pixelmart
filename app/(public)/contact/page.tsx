"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Mail,
  MessageSquareText,
  Send,
  ShieldCheck,
  TriangleAlert,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { api } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { SITE } from "@/lib/constants";
import { fieldErrorsFrom, getErrorMessage } from "@/lib/utils";
import { PageHeader } from "@/components/shared/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { FieldError, FieldHint, Input, Label, Textarea } from "@/components/ui/input";

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(80, "Name is too long"),
  email: z.email("Please enter a valid email address").max(120, "Email is too long"),
  subject: z.string().trim().min(3, "Subject must be at least 3 characters").max(120, "Subject is too long"),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(2000, "Message must be 2000 characters or fewer"),
});

type Field = "name" | "email" | "subject" | "message";
type Errors = Partial<Record<Field, string>>;

const SUBJECT_SUGGESTIONS = [
  "Question about a product",
  "Download or access issue",
  "Billing or refund request",
  "Seller application question",
  "Report a listing or review",
];

const INFO_CARDS = [
  {
    icon: Mail,
    title: "General enquiries",
    body: SITE.email,
    hint: "Product questions, partnerships and feedback.",
    href: `mailto:${SITE.email}`,
  },
  {
    icon: ShieldCheck,
    title: "Orders & downloads",
    body: SITE.supportEmail,
    hint: "Include your order number so we can help faster.",
    href: `mailto:${SITE.supportEmail}`,
  },
  {
    icon: Clock,
    title: "Response time",
    body: "Within 1 business day",
    hint: "Monday to Friday, 9am – 6pm UTC.",
  },
];

const QUICK_LINKS = [
  { label: "How do downloads work?", hint: "Paid orders unlock a signed link in your buyer library.", href: "/dashboard/buyer", cta: "Open library" },
  { label: "How do I start selling?", hint: "Apply as a buyer, get approved by an admin, then upload products.", href: "/become-a-seller", cta: "Become a seller" },
  { label: "Read policies", hint: "Privacy, terms and refund details for buyers and creators.", href: "/terms", cta: "View terms" },
];

export default function ContactPage() {
  const { data: session } = useSession();
  const user = session?.user as { name?: string | null; email?: string | null } | undefined;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  // Convenience prefill for signed-in visitors (still editable).
  useEffect(() => {
    if (user?.name) setName((value) => value || user.name || "");
    if (user?.email) setEmail((value) => value || user.email || "");
  }, [user?.name, user?.email]);

  const setField = (key: Field, value: string) => {
    if (key === "name") setName(value);
    if (key === "email") setEmail(value);
    if (key === "subject") setSubject(value);
    if (key === "message") setMessage(value);
    if (errors[key]) setErrors((previous) => ({ ...previous, [key]: undefined }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");
    const parsed = schema.safeParse({
      name: name.trim(),
      email: email.trim(),
      subject: subject.trim(),
      message: message.trim(),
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
      const { message: apiMessage } = await api.post<{ received: boolean }>("/api/contact", parsed.data, { auth: "none" });
      setSent(true);
      toast.success("Message sent", {
        description: apiMessage || "Thanks for reaching out! Our team usually replies within one business day.",
      });
      setSubject("");
      setMessage("");
    } catch (err) {
      const fields = fieldErrorsFrom(err) as Errors;
      if (Object.keys(fields).length > 0) {
        setErrors(fields);
        toast.error("Please fix the highlighted fields.");
      } else {
        const text = getErrorMessage(err, "We could not send your message right now. Please try again or email us directly.");
        setFormError(text);
        toast.error("Message not sent", { description: text });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <section className="relative overflow-hidden border-b border-line">
        <div className="pixel-grid pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-lime/50 blur-3xl" aria-hidden="true" />
        <div className="container-page relative py-12 md:py-16">
          <PageHeader
            eyebrow="Contact"
            title="Talk to a human at PixelMart."
            description="Question about a product, a download link or selling on the marketplace? Send us a note and we'll get back to you — usually within one business day."
          />
        </div>
      </section>

      <div className="container-page py-12 md:py-16">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12">
          {/* Form */}
          <section aria-labelledby="contact-form-heading" className="min-w-0">
            <h2 id="contact-form-heading" className="font-display text-2xl font-bold tracking-tight text-ink">
              Send a message
            </h2>
            <p className="mt-1.5 text-[15px] leading-relaxed text-ink-muted">
              Fill in the form below and it goes straight to the PixelMart team inbox.
            </p>

            {sent ? (
              <div className="mt-6 rounded-2xl border border-success/30 bg-success/10 p-6 sm:p-8" role="status">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-[12px] border border-success/30 bg-surface text-success">
                  <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display text-xl font-bold tracking-tight text-ink">Message received — thank you!</h3>
                <p className="mt-2 max-w-[56ch] text-[15px] leading-relaxed text-ink-muted">
                  We&apos;ve logged your note and the team will reply to the email address you provided. If it&apos;s urgent,
                  you can also email{" "}
                  <a href={`mailto:${SITE.supportEmail}`} className="font-medium text-primary underline-offset-4 hover:underline">
                    {SITE.supportEmail}
                  </a>
                  .
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <Button variant="primary" onClick={() => setSent(false)}>
                    Send another message
                  </Button>
                  <Link href="/explore" className={buttonVariants({ variant: "secondary" })}>
                    Browse products
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="card-base mt-6 space-y-5 p-5 sm:p-6">
                {formError ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-3 text-sm font-medium text-danger"
                  >
                    <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="leading-relaxed">{formError}</span>
                  </div>
                ) : null}

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="contact-name">Your name</Label>
                    <Input
                      id="contact-name"
                      name="name"
                      autoComplete="name"
                      placeholder="Ada Lovelace"
                      value={name}
                      onChange={(event) => setField("name", event.target.value)}
                      maxLength={80}
                      aria-invalid={errors.name ? true : undefined}
                      disabled={submitting}
                    />
                    <FieldError message={errors.name} />
                  </div>
                  <div>
                    <Label htmlFor="contact-email">Email address</Label>
                    <Input
                      id="contact-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(event) => setField("email", event.target.value)}
                      maxLength={120}
                      aria-invalid={errors.email ? true : undefined}
                      disabled={submitting}
                    />
                    <FieldError message={errors.email} />
                  </div>
                </div>

                <div>
                  <Label htmlFor="contact-subject">Subject</Label>
                  <Input
                    id="contact-subject"
                    name="subject"
                    placeholder="What can we help with?"
                    value={subject}
                    onChange={(event) => setField("subject", event.target.value)}
                    maxLength={120}
                    aria-invalid={errors.subject ? true : undefined}
                    disabled={submitting}
                  />
                  <FieldError message={errors.subject} />
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {SUBJECT_SUGGESTIONS.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => setField("subject", suggestion)}
                        disabled={submitting}
                        className="rounded-full border border-ink/15 bg-paper px-2.5 py-1 text-xs font-medium text-ink-muted transition-colors hover:border-ink hover:bg-lime hover:text-ink disabled:opacity-50"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="contact-message">Message</Label>
                    <span className="mb-1.5 font-mono text-[10px] text-ink-muted">{message.length}/2000</span>
                  </div>
                  <Textarea
                    id="contact-message"
                    name="message"
                    rows={6}
                    placeholder="Share as much detail as you can — order numbers, product links or screenshots help us resolve things faster."
                    value={message}
                    onChange={(event) => setField("message", event.target.value)}
                    maxLength={2000}
                    aria-invalid={errors.message ? true : undefined}
                    disabled={submitting}
                  />
                  <FieldError message={errors.message} />
                  <FieldHint>We only use your email to reply to this enquiry.</FieldHint>
                </div>

                <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
                  <Button type="submit" variant="primary" size="lg" loading={submitting}>
                    {!submitting ? <Send className="h-4 w-4" aria-hidden="true" /> : null}
                    Send message
                  </Button>
                  <p className="text-xs leading-relaxed text-ink-muted">
                    By sending this form you agree to our{" "}
                    <Link href="/privacy" className="font-medium text-primary underline-offset-4 hover:underline">
                      Privacy Policy
                    </Link>
                    .
                  </p>
                </div>
              </form>
            )}

            {/* Quick links */}
            <div className="mt-10">
              <h3 className="font-display text-xl font-bold tracking-tight text-ink">Common questions</h3>
              <ul className="mt-4 grid gap-4 sm:grid-cols-3">
                {QUICK_LINKS.map((item) => (
                  <li key={item.label} className="card-base flex h-full flex-col p-4">
                    <p className="font-display text-[15px] font-bold leading-snug tracking-tight text-ink">{item.label}</p>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{item.hint}</p>
                    <Link
                      href={item.href}
                      className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold text-primary underline-offset-4 hover:underline"
                    >
                      {item.cta}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Sidebar */}
          <aside className="space-y-4">
            <div className="relative overflow-hidden rounded-2xl border border-ink bg-ink p-6 text-paper shadow-hard">
              <div className="pixel-grid-dark pointer-events-none absolute inset-0" aria-hidden="true" />
              <div className="relative">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-lime/40 bg-lime text-ink">
                  <MessageSquareText className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="mt-4 font-display text-2xl font-bold leading-tight tracking-tight text-paper">
                  Real people, real replies.
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-paper/65">
                  PixelMart is run by a small team. Every message is read by a person — no ticket mazes, no canned
                  responses.
                </p>
                <ul className="mt-5 space-y-2.5 text-sm text-paper/75">
                  {[
                    "Order and download issues resolved fast",
                    "Seller applications reviewed by humans",
                    "Reports on listings and reviews taken seriously",
                  ].map((line) => (
                    <li key={line} className="flex items-start gap-2.5">
                      <span className="mt-1.5 inline-flex gap-0.5" aria-hidden="true">
                        <span className="h-1.5 w-1.5 bg-lime" />
                        <span className="h-1.5 w-1.5 bg-primary" />
                      </span>
                      <span className="leading-relaxed">{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {INFO_CARDS.map((card) => {
              const Icon = card.icon;
              const content = (
                <div className="flex items-start gap-3.5">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-ink/15 bg-paper text-primary">
                    <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">{card.title}</p>
                    <p className="mt-0.5 break-words font-display text-[15px] font-bold tracking-tight text-ink">{card.body}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">{card.hint}</p>
                  </div>
                </div>
              );
              return card.href ? (
                <a key={card.title} href={card.href} className="card-base block p-4 transition-colors hover:border-ink hover:bg-lime/30">
                  {content}
                </a>
              ) : (
                <div key={card.title} className="card-base p-4">
                  {content}
                </div>
              );
            })}

            {user ? (
              <div className="rounded-2xl border border-dashed border-ink/25 bg-surface/60 p-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <UserRound className="h-4 w-4 text-primary" aria-hidden="true" />
                  Signed in as {user.email}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  We&apos;ve prefilled your details. For order issues, have your order number ready from{" "}
                  <Link href="/dashboard/buyer/purchases" className="font-medium text-primary underline-offset-4 hover:underline">
                    My purchases
                  </Link>
                  .
                </p>
              </div>
            ) : null}
          </aside>
        </div>
      </div>
    </>
  );
}
