"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  CheckCircle2,
  Clock,
  Pencil,
  Plus,
  Ticket,
  Trash2,
  TriangleAlert,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import type { Coupon } from "@/lib/types";
import { ApiError, api } from "@/lib/api";
import { formatDateTime, formatNumber, formatUsd } from "@/lib/format";
import { cn, getErrorMessage } from "@/lib/utils";
import { DashboardHeading } from "@/components/dashboard/page-heading";
import { StatCard } from "@/components/dashboard/stat-card";
import { DashboardError } from "@/components/dashboard/feedback";
import { TableCard, TBody, Td, Th, THead, TableEmpty, Tr } from "@/components/dashboard/table";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FieldError, FieldHint, Input, Label, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { StatCardsSkeleton, TableSkeleton } from "@/components/ui/skeleton";

const CODE_RE = /^[A-Z0-9_-]{3,20}$/;
const MAX_AMOUNT_CENTS = 10_000_000; // $100,000
const MAX_USES_LIMIT = 1_000_000;

type CouponType = Coupon["type"];
type FieldKey = "code" | "type" | "value" | "minOrder" | "maxUses" | "expiresAt" | "active";
type FormErrors = Partial<Record<FieldKey, string>>;
type BadgeVariant = NonNullable<BadgeProps["variant"]>;

const FIELD_ORDER: FieldKey[] = ["code", "type", "value", "minOrder", "maxUses", "expiresAt", "active"];

interface CouponForm {
  code: string;
  type: CouponType;
  value: string;
  minOrder: string;
  maxUses: string;
  expiresAt: string;
  active: boolean;
}

const pad2 = (value: number) => String(value).padStart(2, "0");

/** Converts an ISO timestamp to the `YYYY-MM-DDTHH:mm` value a datetime-local input expects (local time). */
const toLocalInput = (value: string | Date) => {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}T${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
};

/** Converts a datetime-local value to an ISO string, or null when it isn't a valid date. */
const fromLocalInput = (value: string) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

/** Parses a dollar string ("12", "12.5", "12.50") into integer cents, or null when invalid. */
const parseDollars = (raw: string): number | null => {
  const trimmed = raw.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;
  return Math.round(Number(trimmed) * 100);
};

const defaultExpiry = () => toLocalInput(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000));

const emptyForm = (): CouponForm => ({
  code: "",
  type: "percent",
  value: "10",
  minOrder: "",
  maxUses: "",
  expiresAt: defaultExpiry(),
  active: true,
});

const formFromCoupon = (coupon: Coupon): CouponForm => ({
  code: coupon.code,
  type: coupon.type,
  value: coupon.type === "fixed" ? (coupon.value / 100).toFixed(2) : String(coupon.value),
  minOrder: coupon.minOrder > 0 ? (coupon.minOrder / 100).toFixed(2) : "",
  maxUses: coupon.maxUses != null ? String(coupon.maxUses) : "",
  expiresAt: toLocalInput(coupon.expiresAt),
  active: coupon.active,
});

const describeDiscount = (coupon: Pick<Coupon, "type" | "value">) =>
  coupon.type === "percent" ? `${coupon.value}% off` : `${formatUsd(coupon.value)} off`;

const couponStatus = (coupon: Coupon): { label: string; variant: BadgeVariant } => {
  if (!coupon.active) return { label: "Paused", variant: "neutral" };
  if (coupon.expired) return { label: "Expired", variant: "danger" };
  if (coupon.exhausted) return { label: "Exhausted", variant: "warning" };
  return { label: "Usable", variant: "success" };
};

const validateForm = (form: CouponForm, isEdit: boolean): FormErrors => {
  const errors: FormErrors = {};

  if (!isEdit) {
    const code = form.code.trim().toUpperCase();
    if (!CODE_RE.test(code)) errors.code = "Use 3–20 characters: letters, numbers, - or _";
  }

  const valueRaw = form.value.trim();
  if (form.type === "percent") {
    if (!/^\d+$/.test(valueRaw)) {
      errors.value = "Enter a whole number between 1 and 90.";
    } else {
      const parsed = Number(valueRaw);
      if (parsed < 1 || parsed > 90) errors.value = "Percentage must be between 1 and 90.";
    }
  } else {
    const cents = parseDollars(valueRaw);
    if (cents === null) errors.value = "Enter a dollar amount like 5 or 5.50.";
    else if (cents < 100) errors.value = "Fixed discount must be at least $1.00.";
    else if (cents > MAX_AMOUNT_CENTS) errors.value = "Fixed discount can't exceed $100,000.";
  }

  const minRaw = form.minOrder.trim();
  if (minRaw !== "") {
    const cents = parseDollars(minRaw);
    if (cents === null) errors.minOrder = "Enter a dollar amount like 20 or 19.99, or leave blank.";
    else if (cents > MAX_AMOUNT_CENTS) errors.minOrder = "Minimum order can't exceed $100,000.";
  }

  const maxRaw = form.maxUses.trim();
  if (maxRaw !== "") {
    if (!/^\d+$/.test(maxRaw)) errors.maxUses = "Enter a whole number, or leave blank for unlimited.";
    else {
      const parsed = Number(maxRaw);
      if (parsed < 1 || parsed > MAX_USES_LIMIT) errors.maxUses = "Use a number between 1 and 1,000,000.";
    }
  }

  const iso = fromLocalInput(form.expiresAt);
  if (!iso) errors.expiresAt = "Pick an expiry date and time.";
  else if (!isEdit && new Date(iso).getTime() <= Date.now()) errors.expiresAt = "Expiry date must be in the future.";

  return errors;
};

function CouponsSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading coupons">
      <div className="space-y-2">
        <div className="h-9 w-56 animate-pulse rounded-lg bg-line/60" />
        <div className="h-4 w-[30rem] max-w-full animate-pulse rounded-lg bg-line/50" />
      </div>
      <StatCardsSkeleton count={4} />
      <TableSkeleton rows={5} />
    </div>
  );
}

export default function AdminCouponsPage() {
  const [items, setItems] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Coupon | null>(null);
  const [form, setForm] = useState<CouponForm>(emptyForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Coupon | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get<Coupon[]>("/api/admin/coupons");
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getErrorMessage(err, "We could not load coupons."));
    } finally {
      setLoading(false);
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const closeModal = () => {
    setModalOpen(false);
    setEditing(null);
    setErrors({});
  };

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (coupon: Coupon) => {
    setEditing(coupon);
    setForm(formFromCoupon(coupon));
    setErrors({});
    setModalOpen(true);
  };

  const setField = <K extends keyof CouponForm>(key: K, value: CouponForm[K]) => {
    setForm((previous) => ({ ...previous, [key]: value }));
    if (errors[key as FieldKey]) setErrors((previous) => ({ ...previous, [key as FieldKey]: undefined }));
  };

  /** Switching type changes the unit (percent vs dollars), so clear the value to avoid stale numbers. */
  const handleTypeChange = (nextType: CouponType) => {
    setForm((previous) => ({ ...previous, type: nextType, value: "" }));
    setErrors((previous) => ({ ...previous, type: undefined, value: undefined }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const editingCoupon = editing;
    const nextErrors = validateForm(form, Boolean(editingCoupon));
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      const first = FIELD_ORDER.find((key) => nextErrors[key]);
      if (first) {
        document
          .querySelector<HTMLElement>(`[data-field="${first}"]`)
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return;
    }

    const value = form.type === "percent" ? Number(form.value.trim()) : (parseDollars(form.value) ?? 0);
    const minOrder = form.minOrder.trim() === "" ? 0 : (parseDollars(form.minOrder) ?? 0);
    const maxUses = form.maxUses.trim() === "" ? null : Number(form.maxUses.trim());
    const expiresAt = fromLocalInput(form.expiresAt) as string;
    const base = { type: form.type, value, minOrder, maxUses, expiresAt, active: form.active };

    setSaving(true);
    try {
      if (editingCoupon) {
        const { data } = await api.patch<Coupon>(`/api/admin/coupons/${editingCoupon.id}`, base);
        setItems((previous) => previous.map((item) => (item.id === data.id ? data : item)));
        toast.success("Coupon updated", { description: `${data.code} now gives ${describeDiscount(data)}.` });
      } else {
        const { data } = await api.post<Coupon>("/api/admin/coupons", {
          ...base,
          code: form.code.trim().toUpperCase(),
        });
        setItems((previous) => [data, ...previous]);
        toast.success("Coupon created", {
          description: data.usable
            ? `${data.code} is live — buyers can redeem it at checkout.`
            : `${data.code} was saved, but it isn't usable until you fix its status.`,
        });
      }
      closeModal();
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "";
      if (code === "COUPON_EXISTS") {
        setErrors({ code: "A coupon with this code already exists. Pick a different code." });
        document.querySelector<HTMLElement>('[data-field="code"]')?.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
      if (err instanceof ApiError && err.errors?.length) {
        const mapped: FormErrors = {};
        for (const issue of err.errors) {
          const key = issue.field.split(".")[0] as FieldKey;
          if (FIELD_ORDER.includes(key) && !mapped[key]) mapped[key] = issue.message;
        }
        if (Object.keys(mapped).length > 0) {
          setErrors(mapped);
          return;
        }
      }
      toast.error(editingCoupon ? "Coupon not saved" : "Coupon not created", {
        description: getErrorMessage(err, "The coupon could not be saved."),
      });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteBusy(true);
    try {
      await api.delete<{ id: string; deleted: boolean }>(`/api/admin/coupons/${target.id}`);
      setItems((previous) => previous.filter((item) => item.id !== target.id));
      toast.success("Coupon deleted", { description: `${target.code} can no longer be redeemed.` });
      setDeleteTarget(null);
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "";
      toast.error(code === "COUPON_NOT_FOUND" ? "Coupon already removed" : "Could not delete coupon", {
        description: getErrorMessage(err, "The coupon could not be deleted."),
      });
      setDeleteTarget(null);
      if (code === "COUPON_NOT_FOUND") setReloadKey((value) => value + 1);
    } finally {
      setDeleteBusy(false);
    }
  };

  if (!loaded && loading) return <CouponsSkeleton />;

  if (error && !loaded) {
    return (
      <div className="space-y-6">
        <DashboardHeading
          title="Coupons"
          description="Create and manage the discount codes buyers can redeem at checkout."
        />
        <DashboardError
          title="We couldn't load coupons"
          message={error}
          onRetry={() => setReloadKey((value) => value + 1)}
          retrying={loading}
        />
      </div>
    );
  }

  const usableCount = items.filter((coupon) => coupon.usable).length;
  const totalRedemptions = items.reduce((sum, coupon) => sum + (coupon.usedCount || 0), 0);
  const unusableCount = items.filter((coupon) => coupon.expired || coupon.exhausted).length;
  const isEdit = Boolean(editing);

  return (
    <div className="space-y-6">
      <DashboardHeading
        title="Coupons"
        description="Create and manage the discount codes buyers can redeem at checkout. Coupons apply to the order subtotal, are validated again on the server when payment starts, and can't be combined with another code."
        actions={
          <Button variant="primary" size="md" onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New coupon
          </Button>
        }
      />

      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total coupons"
          value={formatNumber(items.length)}
          hint="Every code on the platform, newest first"
          icon={Ticket}
          tone="ink"
        />
        <StatCard
          label="Usable right now"
          value={formatNumber(usableCount)}
          hint="Active, unexpired and with uses left"
          icon={CheckCircle2}
          tone="lime"
        />
        <StatCard
          label="Total redemptions"
          value={formatNumber(totalRedemptions)}
          hint="Times a code was applied to an order"
          icon={Users}
          tone="sky"
        />
        <StatCard
          label="Expired or exhausted"
          value={formatNumber(unusableCount)}
          hint="No longer redeemable, even if still switched on"
          icon={Clock}
          tone="butter"
        />
      </div>

      <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
        <TableCard
          footer={
            items.length > 0 ? (
              <p className="text-xs leading-relaxed text-ink-muted">
                Showing all <span className="font-mono font-semibold text-ink">{items.length}</span> coupon
                {items.length === 1 ? "" : "s"} · newest first. Pause a code to stop redemptions instantly without
                deleting its history.
              </p>
            ) : undefined
          }
        >
          <THead>
            <Th>Code</Th>
            <Th>Discount</Th>
            <Th>Min. order</Th>
            <Th>Usage</Th>
            <Th>Expires</Th>
            <Th>Status</Th>
            <Th className="text-right">Actions</Th>
          </THead>
          <TBody>
            {items.length === 0 ? (
              <TableEmpty colSpan={7}>
                <div className="mx-auto flex max-w-sm flex-col items-center gap-2">
                  <Ticket className="h-6 w-6 text-ink-muted" aria-hidden="true" />
                  <p className="font-medium text-ink">No coupons yet</p>
                  <p className="text-sm text-ink-muted">
                    Create a discount code for buyers to enter at checkout — percentage or fixed amount, with an expiry
                    date and optional usage cap.
                  </p>
                  <Button variant="primary" size="sm" className="mt-1" onClick={openCreate}>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Create your first coupon
                  </Button>
                </div>
              </TableEmpty>
            ) : (
              items.map((coupon) => {
                const statusInfo = couponStatus(coupon);
                const usagePct =
                  coupon.maxUses && coupon.maxUses > 0
                    ? Math.min(100, Math.round((coupon.usedCount / coupon.maxUses) * 100))
                    : null;
                return (
                  <Tr key={coupon.id}>
                    <Td>
                      <span className="inline-flex items-center gap-2">
                        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-ink/15 bg-paper text-ink">
                          <Ticket className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="font-mono text-sm font-bold uppercase tracking-wider text-ink">
                          {coupon.code}
                        </span>
                      </span>
                    </Td>
                    <Td>
                      <span className="font-mono text-sm font-semibold text-ink">{describeDiscount(coupon)}</span>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                        {coupon.type === "percent" ? "Percentage" : "Fixed amount"}
                      </p>
                    </Td>
                    <Td>
                      <span className="whitespace-nowrap font-mono text-sm text-ink">
                        {coupon.minOrder > 0 ? formatUsd(coupon.minOrder) : "—"}
                      </span>
                      {coupon.minOrder === 0 ? (
                        <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">No minimum</p>
                      ) : null}
                    </Td>
                    <Td>
                      <span className="whitespace-nowrap font-mono text-sm text-ink">
                        {formatNumber(coupon.usedCount)}{" "}
                        <span className="text-ink-muted">/ {coupon.maxUses != null ? formatNumber(coupon.maxUses) : "∞"}</span>
                      </span>
                      {usagePct !== null ? (
                        <span
                          className="mt-1.5 block h-1.5 w-20 overflow-hidden rounded-full bg-line"
                          aria-hidden="true"
                        >
                          <span
                            className={cn(
                              "block h-full rounded-full",
                              usagePct >= 100 ? "bg-warning" : "bg-primary",
                            )}
                            style={{ width: `${usagePct}%` }}
                          />
                        </span>
                      ) : (
                        <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">Unlimited uses</p>
                      )}
                    </Td>
                    <Td>
                      <span className="whitespace-nowrap font-mono text-xs text-ink-muted">
                        {formatDateTime(coupon.expiresAt)}
                      </span>
                      {coupon.expired ? (
                        <p className="font-mono text-[10px] uppercase tracking-wider text-danger">Past expiry</p>
                      ) : null}
                    </Td>
                    <Td>
                      <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
                    </Td>
                    <Td className="text-right">
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => openEdit(coupon)}
                          aria-label={`Edit coupon ${coupon.code}`}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteTarget(coupon)}
                          aria-label={`Delete coupon ${coupon.code}`}
                          title="Delete coupon"
                          className="text-ink-muted hover:text-danger"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    </Td>
                  </Tr>
                );
              })
            )}
          </TBody>
        </TableCard>
      </div>

      <p className="flex items-start gap-2 px-1 text-xs leading-relaxed text-ink-muted">
        <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Deleting a coupon is permanent, but orders that already used it keep their recorded discount. To stop a code
        without removing it, edit it and switch it to paused.
      </p>

      {/* ── Create / edit modal ──────────────────────────────────────── */}
      <Modal
        open={modalOpen}
        onClose={() => {
          if (!saving) closeModal();
        }}
        title={isEdit && editing ? `Edit ${editing.code}` : "Create a coupon"}
        description={
          isEdit
            ? "Update the discount, limits or expiry. Changes apply to the next checkout that redeems this code."
            : "Set up a discount code buyers can enter in their cart. You can pause or edit it at any time."
        }
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={closeModal} disabled={saving}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="coupon-form" loading={saving}>
              {!saving ? (
                isEdit ? (
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Plus className="h-4 w-4" aria-hidden="true" />
                )
              ) : null}
              {isEdit ? "Save changes" : "Create coupon"}
            </Button>
          </>
        }
      >
        <form id="coupon-form" onSubmit={handleSubmit} noValidate className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div data-field="code">
              <Label htmlFor="coupon-code">Coupon code</Label>
              {isEdit ? (
                <Input
                  id="coupon-code"
                  value={form.code}
                  readOnly
                  disabled
                  className="font-mono font-semibold uppercase tracking-wider"
                />
              ) : (
                <Input
                  id="coupon-code"
                  name="code"
                  value={form.code}
                  onChange={(event) => setField("code", event.target.value.toUpperCase().replace(/\s+/g, ""))}
                  placeholder="e.g. SPRING20"
                  maxLength={20}
                  autoComplete="off"
                  spellCheck={false}
                  disabled={saving}
                  aria-invalid={errors.code ? true : undefined}
                  className="font-mono font-semibold uppercase tracking-wider"
                  autoFocus
                />
              )}
              <FieldError message={errors.code} />
              <FieldHint>
                {isEdit
                  ? "Codes can't be changed after creation — delete it and create a new one instead."
                  : "3–20 characters: letters, numbers, - or _. Buyers enter it at checkout (case-insensitive)."}
              </FieldHint>
            </div>

            <div data-field="type">
              <Label htmlFor="coupon-type">Discount type</Label>
              <Select
                id="coupon-type"
                name="type"
                value={form.type}
                onChange={(event) => handleTypeChange(event.target.value as CouponType)}
                disabled={saving}
                aria-invalid={errors.type ? true : undefined}
              >
                <option value="percent">Percentage off</option>
                <option value="fixed">Fixed amount off</option>
              </Select>
              <FieldError message={errors.type} />
              <FieldHint>
                {form.type === "percent"
                  ? "A percentage of the order subtotal, up to 90%."
                  : "A flat dollar amount off the order subtotal, from $1.00."}
              </FieldHint>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div data-field="value">
              <Label htmlFor="coupon-value">{form.type === "percent" ? "Percentage off" : "Amount off"}</Label>
              <div className="relative">
                {form.type === "fixed" ? (
                  <span
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm text-ink-muted"
                    aria-hidden="true"
                  >
                    $
                  </span>
                ) : null}
                <Input
                  id="coupon-value"
                  name="value"
                  inputMode="decimal"
                  value={form.value}
                  onChange={(event) => setField("value", event.target.value)}
                  placeholder={form.type === "percent" ? "10" : "5.00"}
                  disabled={saving}
                  aria-invalid={errors.value ? true : undefined}
                  className={cn("font-mono", form.type === "fixed" ? "pl-7" : "pr-9")}
                />
                {form.type === "percent" ? (
                  <span
                    className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 font-mono text-sm text-ink-muted"
                    aria-hidden="true"
                  >
                    %
                  </span>
                ) : null}
              </div>
              <FieldError message={errors.value} />
              <FieldHint>
                {form.type === "percent"
                  ? "Whole number from 1 to 90."
                  : "Dollars and cents, e.g. 5 or 5.50. Minimum $1.00."}
              </FieldHint>
            </div>

            <div data-field="minOrder">
              <Label htmlFor="coupon-min-order">
                Minimum order <span className="font-normal text-ink-muted">(optional)</span>
              </Label>
              <div className="relative">
                <span
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm text-ink-muted"
                  aria-hidden="true"
                >
                  $
                </span>
                <Input
                  id="coupon-min-order"
                  name="minOrder"
                  inputMode="decimal"
                  value={form.minOrder}
                  onChange={(event) => setField("minOrder", event.target.value)}
                  placeholder="No minimum"
                  disabled={saving}
                  aria-invalid={errors.minOrder ? true : undefined}
                  className="pl-7 font-mono"
                />
              </div>
              <FieldError message={errors.minOrder} />
              <FieldHint>The cart subtotal needed before this code can be applied. Leave blank for no minimum.</FieldHint>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div data-field="maxUses">
              <Label htmlFor="coupon-max-uses">
                Usage limit <span className="font-normal text-ink-muted">(optional)</span>
              </Label>
              <Input
                id="coupon-max-uses"
                name="maxUses"
                inputMode="numeric"
                value={form.maxUses}
                onChange={(event) => setField("maxUses", event.target.value)}
                placeholder="Unlimited"
                disabled={saving}
                aria-invalid={errors.maxUses ? true : undefined}
                className="font-mono"
              />
              <FieldError message={errors.maxUses} />
              <FieldHint>
                Maximum number of paid orders that can redeem this code. Leave blank for unlimited
                {isEdit && editing ? ` — ${formatNumber(editing.usedCount)} already used.` : "."}
              </FieldHint>
            </div>

            <div data-field="expiresAt">
              <Label htmlFor="coupon-expires">Expires at</Label>
              <Input
                id="coupon-expires"
                name="expiresAt"
                type="datetime-local"
                value={form.expiresAt}
                min={isEdit ? undefined : toLocalInput(new Date())}
                onChange={(event) => setField("expiresAt", event.target.value)}
                disabled={saving}
                aria-invalid={errors.expiresAt ? true : undefined}
                className="font-mono text-sm"
              />
              <FieldError message={errors.expiresAt} />
              <FieldHint>
                {isEdit
                  ? "Your local time. Move this into the future to re-enable an expired code."
                  : "Your local time. New coupons must expire in the future."}
              </FieldHint>
            </div>
          </div>

          <div data-field="active">
            <label
              htmlFor="coupon-active"
              className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-line bg-paper px-4 py-3.5"
            >
              <span>
                <span className="block text-sm font-medium text-ink">Active — allow redemptions</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-ink-muted">
                  Switch off to pause the code instantly. Paused coupons still show in this list and can be turned back
                  on at any time.
                </span>
              </span>
              <input
                id="coupon-active"
                name="active"
                type="checkbox"
                checked={form.active}
                onChange={(event) => setField("active", event.target.checked)}
                disabled={saving}
                className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-primary"
              />
            </label>
          </div>
        </form>
      </Modal>

      {/* ── Delete confirm ───────────────────────────────────────────── */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleteBusy) setDeleteTarget(null);
        }}
        onConfirm={() => void confirmDelete()}
        title="Delete this coupon?"
        description={
          deleteTarget
            ? deleteTarget.usedCount > 0
              ? `${deleteTarget.code} has been redeemed ${deleteTarget.usedCount} time${deleteTarget.usedCount === 1 ? "" : "s"}. Deleting it stops any further redemptions; past orders keep their discount. This can't be undone.`
              : `${deleteTarget.code} will be permanently removed and can no longer be redeemed at checkout. This can't be undone.`
            : ""
        }
        confirmLabel="Delete coupon"
        variant="danger"
        loading={deleteBusy}
      />
    </div>
  );
}
