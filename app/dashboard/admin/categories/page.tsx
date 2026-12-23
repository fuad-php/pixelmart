"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Check,
  Eye,
  EyeOff,
  Folder,
  Palette,
  Pencil,
  Plus,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";
import type { Category, Tint } from "@/lib/types";
import { ApiError, api } from "@/lib/api";
import { TINTS } from "@/lib/constants";
import { formatNumber, tintClasses } from "@/lib/format";
import { cn, getErrorMessage } from "@/lib/utils";
import { DashboardHeading } from "@/components/dashboard/page-heading";
import { StatCard } from "@/components/dashboard/stat-card";
import { DashboardError } from "@/components/dashboard/feedback";
import { TableCard, TBody, Td, Th, THead, TableEmpty, Tr } from "@/components/dashboard/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FieldError, FieldHint, Input, Label, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { StatCardsSkeleton, TableSkeleton } from "@/components/ui/skeleton";

type FieldKey = "name" | "description" | "tint" | "active";
type FormErrors = Partial<Record<FieldKey, string>>;

const FIELD_ORDER: FieldKey[] = ["name", "description", "tint", "active"];

const TINT_OPTIONS: { value: Tint; label: string }[] = TINTS.map((value) => ({
  value,
  label: value.charAt(0).toUpperCase() + value.slice(1),
}));

interface CategoryForm {
  name: string;
  description: string;
  tint: Tint;
  active: boolean;
}

const EMPTY_FORM: CategoryForm = { name: "", description: "", tint: "mint", active: true };

const formFromCategory = (category: Category): CategoryForm => ({
  name: category.name,
  description: category.description || "",
  tint: TINT_OPTIONS.some((option) => option.value === category.tint) ? category.tint : "mint",
  active: category.active,
});

const validateForm = (form: CategoryForm): FormErrors => {
  const errors: FormErrors = {};
  const name = form.name.trim();
  if (name.length < 2) errors.name = "Category name must be at least 2 characters.";
  else if (name.length > 40) errors.name = "Category name must be 40 characters or fewer.";
  if (form.description.trim().length > 160) errors.description = "Description must be 160 characters or fewer.";
  return errors;
};

function CategoriesSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading categories">
      <div className="space-y-2">
        <div className="h-9 w-56 animate-pulse rounded-lg bg-line/60" />
        <div className="h-4 w-[30rem] max-w-full animate-pulse rounded-lg bg-line/50" />
      </div>
      <StatCardsSkeleton count={3} />
      <TableSkeleton rows={6} />
    </div>
  );
}

export default function AdminCategoriesPage() {
  const [items, setItems] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState<CategoryForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);

  const [toggleBusyId, setToggleBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get<Category[]>("/api/admin/categories");
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getErrorMessage(err, "We could not load categories."));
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
    setForm(EMPTY_FORM);
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (category: Category) => {
    setEditing(category);
    setForm(formFromCategory(category));
    setErrors({});
    setModalOpen(true);
  };

  const setField = <K extends keyof CategoryForm>(key: K, value: CategoryForm[K]) => {
    setForm((previous) => ({ ...previous, [key]: value }));
    if (errors[key as FieldKey]) setErrors((previous) => ({ ...previous, [key as FieldKey]: undefined }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const editingCategory = editing;
    const nextErrors = validateForm(form);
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

    const name = form.name.trim();
    const description = form.description.trim();
    const tint = form.tint;

    setSaving(true);
    try {
      if (editingCategory) {
        const { data } = await api.patch<Category>(`/api/admin/categories/${editingCategory.id}`, {
          name,
          description,
          tint,
          active: form.active,
        });
        setItems((previous) => previous.map((item) => (item.id === data.id ? data : item)));
        toast.success("Category updated", {
          description: data.active
            ? `${data.name} is visible in public browse and can be picked for new listings.`
            : `${data.name} is hidden from public browse. Existing products keep their category.`,
        });
      } else {
        const { data } = await api.post<Category>("/api/admin/categories", { name, description, tint });
        setItems((previous) => [...previous, data]);
        toast.success("Category created", {
          description: `${data.name} is live — sellers can pick it for new products right away.`,
        });
      }
      closeModal();
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "";
      if (code === "CATEGORY_EXISTS") {
        setErrors({ name: "A category with this name already exists. Try a more specific name." });
        document.querySelector<HTMLElement>('[data-field="name"]')?.scrollIntoView({ behavior: "smooth", block: "center" });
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
      toast.error(editingCategory ? "Category not saved" : "Category not created", {
        description: getErrorMessage(err, "The category could not be saved."),
      });
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (category: Category) => {
    const nextActive = !category.active;
    setToggleBusyId(category.id);
    try {
      const { data } = await api.patch<Category>(`/api/admin/categories/${category.id}`, { active: nextActive });
      setItems((previous) => previous.map((item) => (item.id === data.id ? data : item)));
      toast.success(nextActive ? "Category activated" : "Category hidden", {
        description: nextActive
          ? `${data.name} is visible in public browse and can be picked for new listings.`
          : `${data.name} is hidden from public browse. Existing products keep their category.`,
      });
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "";
      toast.error(code === "CATEGORY_NOT_FOUND" ? "Category already removed" : "Could not update category", {
        description: getErrorMessage(err, "The category could not be updated."),
      });
      if (code === "CATEGORY_NOT_FOUND") setReloadKey((value) => value + 1);
    } finally {
      setToggleBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteBusy(true);
    try {
      await api.delete<{ id: string; deleted: boolean }>(`/api/admin/categories/${target.id}`);
      setItems((previous) => previous.filter((item) => item.id !== target.id));
      toast.success("Category deleted", { description: `${target.name} was removed from the marketplace.` });
      setDeleteTarget(null);
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "";
      if (code === "CATEGORY_IN_USE") {
        toast.error("Category is in use", {
          description: getErrorMessage(
            err,
            "Products still use this category. Deactivate it instead to hide it from browse and new listings.",
          ),
        });
      } else if (code === "CATEGORY_NOT_FOUND") {
        toast.info("This category was already removed.");
        setReloadKey((value) => value + 1);
      } else {
        toast.error("Could not delete category", {
          description: getErrorMessage(err, "The category could not be deleted."),
        });
      }
      setDeleteTarget(null);
    } finally {
      setDeleteBusy(false);
    }
  };

  if (!loaded && loading) return <CategoriesSkeleton />;

  if (error && !loaded) {
    return (
      <div className="space-y-6">
        <DashboardHeading
          title="Categories"
          description="Organise the marketplace catalog. Categories power browse filters, product listings and the category mix chart."
        />
        <DashboardError
          title="We couldn't load categories"
          message={error}
          onRetry={() => setReloadKey((value) => value + 1)}
          retrying={loading}
        />
      </div>
    );
  }

  const activeCount = items.filter((category) => category.active).length;
  const hiddenCount = items.length - activeCount;
  const isEdit = Boolean(editing);
  const previewName = form.name.trim() || "Category name";
  const previewTint = tintClasses[form.tint] || "bg-paper text-ink";

  return (
    <div className="space-y-6">
      <DashboardHeading
        title="Categories"
        description="Organise the marketplace catalog. Categories power the Explore filters, product listings and the category mix chart. Deactivating a category hides it from public browse and new listings while existing products keep their category."
        actions={
          <Button variant="primary" size="md" onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New category
          </Button>
        }
      />

      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total categories"
          value={formatNumber(items.length)}
          hint="Including hidden categories"
          icon={Folder}
          tone="ink"
        />
        <StatCard
          label="Active & public"
          value={formatNumber(activeCount)}
          hint="Shown in Explore and available for new listings"
          icon={Eye}
          tone="lime"
        />
        <StatCard
          label="Hidden"
          value={formatNumber(hiddenCount)}
          hint="Still attached to existing products, not selectable"
          icon={EyeOff}
          tone="butter"
        />
      </div>

      <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
        <TableCard
          footer={
            items.length > 0 ? (
              <p className="text-xs leading-relaxed text-ink-muted">
                Showing all <span className="font-mono font-semibold text-ink">{items.length}</span> categor
                {items.length === 1 ? "y" : "ies"}. Categories that still have products can&apos;t be deleted — hide
                them instead.
              </p>
            ) : undefined
          }
        >
          <THead>
            <Th>Category</Th>
            <Th>Description</Th>
            <Th>Status</Th>
            <Th className="text-right">Actions</Th>
          </THead>
          <TBody>
            {items.length === 0 ? (
              <TableEmpty colSpan={4}>
                <div className="mx-auto flex max-w-sm flex-col items-center gap-2">
                  <Folder className="h-6 w-6 text-ink-muted" aria-hidden="true" />
                  <p className="font-medium text-ink">No categories yet</p>
                  <p className="text-sm text-ink-muted">
                    Create your first category so sellers can pick it when they list a product.
                  </p>
                  <Button variant="primary" size="sm" className="mt-1" onClick={openCreate}>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Create a category
                  </Button>
                </div>
              </TableEmpty>
            ) : (
              items.map((category) => {
                const tint = tintClasses[category.tint] || "bg-paper text-ink";
                const busy = toggleBusyId === category.id;
                return (
                  <Tr key={category.id}>
                    <Td>
                      <div className="flex items-center gap-3">
                        <span
                          className={cn(
                            "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-ink/15 font-display text-lg font-bold",
                            tint,
                          )}
                          aria-hidden="true"
                        >
                          {category.name.charAt(0).toUpperCase()}
                        </span>
                        <div className="min-w-0 max-w-[220px]">
                          {category.active ? (
                            <Link
                              href={`/explore?category=${category.slug}`}
                              className="block truncate font-display text-[15px] font-bold leading-snug tracking-tight text-ink transition-colors hover:text-primary"
                              title={`Browse ${category.name} on Explore`}
                            >
                              {category.name}
                            </Link>
                          ) : (
                            <span className="block truncate font-display text-[15px] font-bold leading-snug tracking-tight text-ink">
                              {category.name}
                            </span>
                          )}
                          <p className="truncate font-mono text-[11px] text-ink-muted">/{category.slug}</p>
                        </div>
                      </div>
                    </Td>
                    <Td>
                      {category.description ? (
                        <p className="max-w-md text-sm leading-relaxed text-ink-muted">{category.description}</p>
                      ) : (
                        <span className="text-sm italic text-ink-muted/70">No description</span>
                      )}
                    </Td>
                    <Td>
                      <Badge variant={category.active ? "success" : "neutral"}>
                        {category.active ? "Active" : "Hidden"}
                      </Badge>
                    </Td>
                    <Td className="text-right">
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => openEdit(category)}
                          disabled={busy}
                          aria-label={`Edit category ${category.name}`}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => void toggleActive(category)}
                          loading={busy}
                          aria-label={category.active ? `Hide category ${category.name}` : `Activate category ${category.name}`}
                          title={category.active ? "Hide from public browse" : "Activate and show publicly"}
                          className={category.active ? "text-ink-muted" : "text-success hover:bg-success/10"}
                        >
                          {!busy ? (
                            category.active ? (
                              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            )
                          ) : null}
                          {category.active ? "Hide" : "Activate"}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteTarget(category)}
                          disabled={busy}
                          aria-label={`Delete category ${category.name}`}
                          title="Delete category"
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
        A category&apos;s slug is generated from its name when it&apos;s created and never changes, so renaming a
        category won&apos;t break existing product links. Hidden categories stay attached to the products already in
        them, but are removed from the Explore filter and the new-product picker.
      </p>

      {/* ── Create / edit modal ──────────────────────────────────────── */}
      <Modal
        open={modalOpen}
        onClose={() => {
          if (!saving) closeModal();
        }}
        title={isEdit && editing ? `Edit ${editing.name}` : "Create a category"}
        description={
          isEdit
            ? "Update how this category appears across the marketplace. The URL slug stays the same."
            : "Add a new category for sellers to choose from when they list a product."
        }
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={closeModal} disabled={saving}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="category-form" loading={saving}>
              {!saving ? (
                isEdit ? (
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Plus className="h-4 w-4" aria-hidden="true" />
                )
              ) : null}
              {isEdit ? "Save changes" : "Create category"}
            </Button>
          </>
        }
      >
        <form id="category-form" onSubmit={handleSubmit} noValidate className="space-y-5">
          {/* Live preview */}
          <div className="flex items-center gap-3 rounded-xl border border-line bg-paper/60 px-4 py-3">
            <span
              className={cn(
                "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-ink/15 font-display text-lg font-bold",
                previewTint,
              )}
              aria-hidden="true"
            >
              {(form.name.trim().charAt(0) || "C").toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate font-display text-base font-bold leading-tight tracking-tight text-ink">
                {previewName}
              </p>
              <p className="mt-0.5 truncate font-mono text-[11px] text-ink-muted">
                {editing ? `/explore?category=${editing.slug}` : "Slug is generated from the name on save"}
              </p>
            </div>
            <span className="ml-auto shrink-0">
              <Badge variant={form.active ? "success" : "neutral"}>{form.active ? "Active" : "Hidden"}</Badge>
            </span>
          </div>

          <div data-field="name">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="category-name">Category name</Label>
              <span className="mb-1.5 font-mono text-[10px] text-ink-muted">{form.name.trim().length}/40</span>
            </div>
            <Input
              id="category-name"
              name="name"
              placeholder="e.g. Notion Templates"
              value={form.name}
              onChange={(event) => setField("name", event.target.value)}
              maxLength={40}
              disabled={saving}
              aria-invalid={errors.name ? true : undefined}
              autoComplete="off"
              autoFocus
            />
            <FieldError message={errors.name} />
            <FieldHint>2–40 characters. Shown in Explore filters, product cards and seller forms.</FieldHint>
          </div>

          <div data-field="description">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="category-description">
                Description <span className="font-normal text-ink-muted">(optional)</span>
              </Label>
              <span className="mb-1.5 font-mono text-[10px] text-ink-muted">
                {form.description.trim().length}/160
              </span>
            </div>
            <Textarea
              id="category-description"
              name="description"
              rows={2}
              placeholder="One line that helps buyers and sellers understand what belongs here."
              value={form.description}
              onChange={(event) => setField("description", event.target.value)}
              maxLength={160}
              disabled={saving}
              aria-invalid={errors.description ? true : undefined}
              className="min-h-[76px]"
            />
            <FieldError message={errors.description} />
            <FieldHint>Up to 160 characters. Shown as helper text in admin and seller views.</FieldHint>
          </div>

          <div data-field="tint">
            <Label id="category-tint-label">
              <Palette className="mr-1.5 inline h-3.5 w-3.5 -translate-y-px text-ink-muted" aria-hidden="true" />
              Colour tint
            </Label>
            <div role="group" aria-labelledby="category-tint-label" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {TINT_OPTIONS.map((option) => {
                const selected = form.tint === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setField("tint", option.value)}
                    aria-pressed={selected}
                    disabled={saving}
                    className={cn(
                      "flex items-center gap-2 rounded-[10px] border px-3 py-2 text-left text-sm font-semibold transition-all disabled:opacity-60",
                      selected
                        ? "border-ink bg-surface text-ink shadow-hard-sm"
                        : "border-ink/15 bg-paper text-ink-muted hover:border-ink/40 hover:text-ink",
                    )}
                  >
                    <span
                      className={cn(
                        "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-ink/15",
                        tintClasses[option.value],
                      )}
                      aria-hidden="true"
                    >
                      {selected ? <Check className="h-4 w-4" aria-hidden="true" /> : null}
                    </span>
                    {option.label}
                  </button>
                );
              })}
            </div>
            <FieldError message={errors.tint} />
            <FieldHint>
              Used for the category chip on product cards, Explore filters and dashboards. Pick whichever reads best
              with the category name.
            </FieldHint>
          </div>

          {isEdit ? (
            <div data-field="active">
              <label
                htmlFor="category-active"
                className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-line bg-paper px-4 py-3.5"
              >
                <span>
                  <span className="block text-sm font-medium text-ink">Active — show in public browse</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-ink-muted">
                    When hidden, this category disappears from the Explore filter and the new-product picker. Existing
                    products keep their category and stay visible on the marketplace.
                  </span>
                </span>
                <input
                  id="category-active"
                  name="active"
                  type="checkbox"
                  checked={form.active}
                  onChange={(event) => setField("active", event.target.checked)}
                  disabled={saving}
                  className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-primary"
                />
              </label>
            </div>
          ) : (
            <p className="rounded-xl border border-ink/10 bg-paper px-4 py-3 text-xs leading-relaxed text-ink-muted">
              New categories are active immediately and appear in Explore and the seller product form. You can hide or
              rename them at any time.
            </p>
          )}
        </form>
      </Modal>

      {/* ── Delete confirm ───────────────────────────────────────────── */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleteBusy) setDeleteTarget(null);
        }}
        onConfirm={() => void confirmDelete()}
        title="Delete this category?"
        description={
          deleteTarget
            ? `"${deleteTarget.name}" will be permanently removed. If any product still uses it, the server will refuse and you can hide the category instead.`
            : ""
        }
        confirmLabel="Delete category"
        variant="danger"
        loading={deleteBusy}
      />
    </div>
  );
}
