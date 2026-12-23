"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  FileArchive,
  ImagePlus,
  Info,
  Link2,
  Loader2,
  Plus,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { Category, ProductImage, SellerProduct } from "@/lib/types";
import { ApiError, api } from "@/lib/api";
import {
  FALLBACK_CATEGORIES,
  FILE_TYPES,
  MAX_IMAGE_BYTES,
  MAX_PREVIEW_IMAGES,
  MAX_PRODUCT_FILE_BYTES,
} from "@/lib/constants";
import { formatBytes, formatUsd } from "@/lib/format";
import { uploadWithProgress } from "@/lib/upload";
import { cn, getErrorMessage, isValidUrl } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import { FieldError, FieldHint, Input, Label, Select, Textarea } from "@/components/ui/input";

interface ImageValue {
  url: string;
  publicId: string | null;
}

interface UploadedFile {
  token: string;
  name: string;
  bytes: number;
  format: string;
}

type FieldKey =
  | "name"
  | "categorySlug"
  | "shortDescription"
  | "fullDescription"
  | "price"
  | "discountPrice"
  | "tags"
  | "thumbnail"
  | "previewImages"
  | "file"
  | "form";

type FormErrors = Partial<Record<FieldKey, string>>;

const ERROR_KEYS: FieldKey[] = [
  "name",
  "categorySlug",
  "shortDescription",
  "fullDescription",
  "price",
  "discountPrice",
  "tags",
  "thumbnail",
  "previewImages",
  "file",
  "form",
];

const centsToInput = (cents: number | null | undefined) => {
  if (cents === null || cents === undefined) return "";
  return cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2);
};

/** Returns cents, `null` for an empty field, or `NaN` when the text isn't a valid amount. */
const parseDollars = (raw: string): number | null => {
  const value = raw.trim().replace(/^\$/, "").replace(/,/g, "");
  if (value === "") return null;
  if (!/^\d+(\.\d{1,2})?$/.test(value)) return Number.NaN;
  return Math.round(Number(value) * 100);
};

const normalizeTags = (raw: string[]) => {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of raw) {
    const tag = item.trim().replace(/\s+/g, " ");
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(tag);
  }
  return result;
};

const IMAGE_ACCEPT = "image/png,image/jpeg,image/webp,image/gif";
const FILE_ACCEPT = FILE_TYPES.map((type) => `.${type}`).join(",");

export interface ProductFormProps {
  mode: "create" | "edit";
  /** Required when `mode === "edit"`. */
  product?: SellerProduct;
}

/**
 * Shared listing form for creating and editing seller products.
 *
 * - Images upload to `/api/uploads/image` (Cloudinary) with a paste-URL fallback.
 * - The private product file uploads via XHR with real progress to
 *   `/api/seller/uploads/product-file`, which returns a short-lived signed token.
 * - Editing keeps the existing file unless the seller replaces it, and every save
 *   sends the listing back to admin review.
 */
export function ProductForm({ mode, product }: ProductFormProps) {
  const router = useRouter();
  const isEdit = mode === "edit" && Boolean(product);

  // ── Basics ───────────────────────────────────────────────────────────
  const [name, setName] = useState(product?.name || "");
  const [categorySlug, setCategorySlug] = useState(product?.categorySlug || "");
  const [shortDescription, setShortDescription] = useState(product?.shortDescription || "");
  const [fullDescription, setFullDescription] = useState(product?.fullDescription || "");

  // ── Pricing ──────────────────────────────────────────────────────────
  const [priceInput, setPriceInput] = useState(product ? centsToInput(product.price) : "");
  const [discountInput, setDiscountInput] = useState(product ? centsToInput(product.discountPrice) : "");

  // ── Tags ─────────────────────────────────────────────────────────────
  const [tags, setTags] = useState<string[]>(product?.tags || []);
  const [tagInput, setTagInput] = useState("");

  // ── Media ────────────────────────────────────────────────────────────
  const [thumbnail, setThumbnail] = useState<ImageValue | null>(
    product?.thumbnail?.url ? { url: product.thumbnail.url, publicId: product.thumbnail.publicId || null } : null,
  );
  const [previewImages, setPreviewImages] = useState<ImageValue[]>(
    (product?.previewImages || [])
      .filter((image) => Boolean(image?.url))
      .map((image) => ({ url: image.url, publicId: image.publicId || null })),
  );
  const [thumbUrlInput, setThumbUrlInput] = useState("");
  const [previewUrlInput, setPreviewUrlInput] = useState("");
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [uploadingPreviews, setUploadingPreviews] = useState(false);

  // ── Product file ─────────────────────────────────────────────────────
  const [file, setFile] = useState<UploadedFile | null>(null);
  const [fileProgress, setFileProgress] = useState<number | null>(null);

  // ── Form state ───────────────────────────────────────────────────────
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const [categories, setCategories] = useState<Category[]>(() =>
    FALLBACK_CATEGORIES.filter((category) => category.active !== false),
  );

  const thumbInputRef = useRef<HTMLInputElement>(null);
  const previewInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    api
      .get<Category[]>("/api/categories", { auth: "none" })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        if (Array.isArray(data) && data.length > 0) setCategories(data.filter((category) => category.active !== false));
      })
      .catch(() => {
        // Keep the bundled fallback categories when the API is unreachable.
      });
    return () => controller.abort();
  }, []);

  useEffect(() => () => uploadAbortRef.current?.abort(), []);

  // In edit mode, keep showing the current category even if an admin deactivated it.
  const categoryOptions = useMemo(() => {
    if (categorySlug && !categories.some((category) => category.slug === categorySlug)) {
      return [
        ...categories,
        {
          id: `current-${categorySlug}`,
          name: `${product?.categoryName || categorySlug} (currently unavailable)`,
          slug: categorySlug,
          description: "",
          tint: "mint" as const,
          active: false,
        },
      ];
    }
    return categories;
  }, [categories, categorySlug, product?.categoryName]);

  const setFieldError = (key: FieldKey, message?: string) => {
    setErrors((previous) => ({ ...previous, [key]: message }));
  };

  const clearError = (key: FieldKey) => {
    setErrors((previous) => {
      if (!previous[key]) return previous;
      const next = { ...previous };
      delete next[key];
      return next;
    });
  };

  // ── Images ───────────────────────────────────────────────────────────
  const uploadImageFile = async (raw: File): Promise<ImageValue> => {
    if (!raw.type.startsWith("image/")) {
      throw new Error("Choose an image file (JPG, PNG, WebP or GIF).");
    }
    if (raw.size > MAX_IMAGE_BYTES) {
      throw new Error(`Images must be ${formatBytes(MAX_IMAGE_BYTES)} or smaller.`);
    }
    const formData = new FormData();
    formData.append("image", raw);
    const { data } = await api.upload<{ url: string; publicId: string; width: number; height: number }>(
      "/api/uploads/image",
      formData,
    );
    return { url: data.url, publicId: data.publicId || null };
  };

  const imageErrorMessage = (error: unknown) => {
    if (error instanceof ApiError && (error.status === 503 || error.code === "STORAGE_NOT_CONFIGURED")) {
      return "Image hosting isn't configured on the server yet. Paste a direct image URL instead.";
    }
    return getErrorMessage(error, "We could not upload that image.");
  };

  const handleThumbnailFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0];
    event.target.value = "";
    if (!picked) return;
    setUploadingThumb(true);
    clearError("thumbnail");
    try {
      const uploaded = await uploadImageFile(picked);
      setThumbnail(uploaded);
      toast.success("Thumbnail uploaded");
    } catch (error) {
      const message = imageErrorMessage(error);
      setFieldError("thumbnail", message);
      toast.error("Thumbnail not uploaded", { description: message });
    } finally {
      setUploadingThumb(false);
    }
  };

  const applyThumbnailUrl = () => {
    const value = thumbUrlInput.trim();
    if (!value) return;
    if (!isValidUrl(value)) {
      setFieldError("thumbnail", "Enter a valid image URL starting with http:// or https://.");
      return;
    }
    setThumbnail({ url: value, publicId: null });
    setThumbUrlInput("");
    clearError("thumbnail");
    toast.success("Thumbnail set from URL");
  };

  const handlePreviewFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(event.target.files || []);
    event.target.value = "";
    if (picked.length === 0) return;
    const room = MAX_PREVIEW_IMAGES - previewImages.length;
    if (room <= 0) {
      setFieldError("previewImages", `You can add up to ${MAX_PREVIEW_IMAGES} preview images.`);
      return;
    }
    const batch = picked.slice(0, room);
    setUploadingPreviews(true);
    clearError("previewImages");
    try {
      const uploaded: ImageValue[] = [];
      for (const item of batch) {
        uploaded.push(await uploadImageFile(item));
      }
      setPreviewImages((previous) => [...previous, ...uploaded].slice(0, MAX_PREVIEW_IMAGES));
      toast.success(`${uploaded.length} preview image${uploaded.length === 1 ? "" : "s"} uploaded`);
    } catch (error) {
      const message = imageErrorMessage(error);
      setFieldError("previewImages", message);
      toast.error("Preview image not uploaded", { description: message });
    } finally {
      setUploadingPreviews(false);
    }
  };

  const applyPreviewUrl = () => {
    const value = previewUrlInput.trim();
    if (!value) return;
    if (previewImages.length >= MAX_PREVIEW_IMAGES) {
      setFieldError("previewImages", `You can add up to ${MAX_PREVIEW_IMAGES} preview images.`);
      return;
    }
    if (!isValidUrl(value)) {
      setFieldError("previewImages", "Enter a valid image URL starting with http:// or https://.");
      return;
    }
    setPreviewImages((previous) => [...previous, { url: value, publicId: null }].slice(0, MAX_PREVIEW_IMAGES));
    setPreviewUrlInput("");
    clearError("previewImages");
  };

  const removePreview = (url: string) => {
    setPreviewImages((previous) => previous.filter((image) => image.url !== url));
    clearError("previewImages");
  };

  // ── Product file ─────────────────────────────────────────────────────
  const existingFile = isEdit && product
    ? {
        name: product.fileName || `product-file.${product.fileType}`,
        bytes: product.file?.bytes ?? product.fileSize,
        format: product.file?.format || product.fileType,
      }
    : null;

  const handleProductFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0];
    event.target.value = "";
    if (!picked) return;
    clearError("file");

    const extension = picked.name.split(".").pop()?.toLowerCase() || "";
    if (!(FILE_TYPES as readonly string[]).includes(extension)) {
      setFieldError("file", `Unsupported file type. Accepted formats: ${FILE_TYPES.map((type) => `.${type}`).join(", ")}.`);
      return;
    }
    if (picked.size <= 0) {
      setFieldError("file", "That file is empty. Choose the product file buyers will download.");
      return;
    }
    if (picked.size > MAX_PRODUCT_FILE_BYTES) {
      setFieldError("file", `Product files must be ${formatBytes(MAX_PRODUCT_FILE_BYTES)} or smaller.`);
      return;
    }

    const formData = new FormData();
    formData.append("file", picked);
    uploadAbortRef.current?.abort();
    const controller = new AbortController();
    uploadAbortRef.current = controller;
    setFileProgress(0);
    try {
      const data = await uploadWithProgress<{ token: string; name: string; bytes: number; format: string }>(
        "/api/seller/uploads/product-file",
        formData,
        { signal: controller.signal, onProgress: (percent) => setFileProgress(percent) },
      );
      setFile({
        token: data.token,
        name: data.name || picked.name,
        bytes: data.bytes ?? picked.size,
        format: (data.format || extension).toLowerCase(),
      });
      toast.success("Product file uploaded", { description: "It's stored privately — buyers get signed links only." });
    } catch (error) {
      if (!(error instanceof ApiError && error.code === "ABORTED")) {
        const message =
          error instanceof ApiError && (error.status === 503 || error.code === "STORAGE_NOT_CONFIGURED")
            ? "Private file storage isn't configured on the server yet. Add Cloudinary credentials to enable uploads."
            : getErrorMessage(error, "We could not upload that file.");
        setFieldError("file", message);
        toast.error("File not uploaded", { description: message });
      }
    } finally {
      if (uploadAbortRef.current === controller) uploadAbortRef.current = null;
      setFileProgress(null);
    }
  };

  // ── Tags ─────────────────────────────────────────────────────────────
  const addTags = (raw: string) => {
    const candidates = raw
      .split(",")
      .map((item) => item.trim().replace(/\s+/g, " "))
      .filter(Boolean);
    if (candidates.length === 0) return;
    let next = [...tags];
    for (const candidate of candidates) {
      if (candidate.length < 2) {
        setFieldError("tags", "Tags must be at least 2 characters.");
        return;
      }
      if (candidate.length > 24) {
        setFieldError("tags", "Tags must be 24 characters or fewer.");
        return;
      }
      if (next.some((tag) => tag.toLowerCase() === candidate.toLowerCase())) continue;
      if (next.length >= 8) {
        setFieldError("tags", "You can add up to 8 tags.");
        return;
      }
      next = [...next, candidate];
    }
    setTags(next);
    setTagInput("");
    clearError("tags");
  };

  const handleTagKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addTags(tagInput);
    } else if (event.key === "Backspace" && tagInput === "" && tags.length > 0) {
      setTags((previous) => previous.slice(0, -1));
    }
  };

  const removeTag = (tag: string) => {
    setTags((previous) => previous.filter((item) => item !== tag));
    clearError("tags");
  };

  // ── Derived pricing ──────────────────────────────────────────────────
  const priceCents = parseDollars(priceInput);
  const discountCents = parseDollars(discountInput);
  const pricePreview = useMemo(() => {
    if (priceCents === null || Number.isNaN(priceCents) || priceCents <= 0) return null;
    const effective =
      discountCents !== null && !Number.isNaN(discountCents) && discountCents > 0 && discountCents < priceCents
        ? discountCents
        : priceCents;
    const percent = effective < priceCents ? Math.round(((priceCents - effective) / priceCents) * 100) : 0;
    return { effective, percent };
  }, [priceCents, discountCents]);

  // ── Submit ───────────────────────────────────────────────────────────
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: FormErrors = {};

    const trimmedName = name.trim();
    if (trimmedName.length < 3) nextErrors.name = "Product name must be at least 3 characters.";
    else if (trimmedName.length > 120) nextErrors.name = "Product name must be 120 characters or fewer.";

    if (!categorySlug) nextErrors.categorySlug = "Choose the category that fits your product best.";

    const trimmedShort = shortDescription.trim();
    if (trimmedShort.length < 20) nextErrors.shortDescription = "Short description must be at least 20 characters.";
    else if (trimmedShort.length > 240) nextErrors.shortDescription = "Short description must be 240 characters or fewer.";

    const trimmedFull = fullDescription.trim();
    if (trimmedFull.length < 40) nextErrors.fullDescription = "Full description must be at least 40 characters.";
    else if (trimmedFull.length > 8000) nextErrors.fullDescription = "Full description must be 8000 characters or fewer.";

    // Price
    let validPrice: number | null = null;
    if (priceCents === null) nextErrors.price = "Enter a regular price.";
    else if (Number.isNaN(priceCents)) nextErrors.price = "Enter a valid price with up to 2 decimals (e.g. 29 or 29.99).";
    else if (priceCents < 100) nextErrors.price = "Regular price must be at least $1.00.";
    else if (priceCents > 10_000_000) nextErrors.price = "Regular price is too high.";
    else validPrice = priceCents;

    // Discount price
    let validDiscount: number | null = null;
    if (discountInput.trim() !== "") {
      if (discountCents === null || Number.isNaN(discountCents)) {
        nextErrors.discountPrice = "Enter a valid discount price with up to 2 decimals, or leave it blank.";
      } else if (discountCents < 100) {
        nextErrors.discountPrice = "Discount price must be at least $1.00.";
      } else if (discountCents > 10_000_000) {
        nextErrors.discountPrice = "Discount price is too high.";
      } else if (validPrice !== null && discountCents >= validPrice) {
        nextErrors.discountPrice = "Discount price must be lower than the regular price.";
      } else {
        validDiscount = discountCents;
      }
    }

    // Tags (include anything still sitting in the input)
    const allTags = normalizeTags([...tags, ...tagInput.split(",")]);
    if (allTags.length === 0) nextErrors.tags = "Add at least one tag so buyers can discover your product.";
    else if (allTags.length > 8) nextErrors.tags = "You can add up to 8 tags.";
    else if (allTags.some((tag) => tag.length < 2)) nextErrors.tags = "Tags must be at least 2 characters.";
    else if (allTags.some((tag) => tag.length > 24)) nextErrors.tags = "Tags must be 24 characters or fewer.";

    // Media
    if (!thumbnail?.url) nextErrors.thumbnail = "Upload a thumbnail image or paste an image URL.";
    else if (!isValidUrl(thumbnail.url)) nextErrors.thumbnail = "The thumbnail must be a valid http(s) image URL.";
    if (previewImages.length > MAX_PREVIEW_IMAGES) {
      nextErrors.previewImages = `You can add up to ${MAX_PREVIEW_IMAGES} preview images.`;
    }

    // File
    if (!file && !existingFile) nextErrors.file = "Upload the digital product file buyers will download.";

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      const first = Object.keys(nextErrors)[0];
      toast.error("Please fix the highlighted fields", {
        description: nextErrors[first as FieldKey],
      });
      const element = document.querySelector<HTMLElement>(`[data-field="${first}"]`);
      element?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    if (validPrice === null || !thumbnail) return;

    const toImagePayload = (image: ImageValue): ProductImage => ({
      url: image.url,
      publicId: image.publicId || undefined,
    });

    const payload: Record<string, unknown> = {
      name: trimmedName,
      shortDescription: trimmedShort,
      fullDescription: trimmedFull,
      thumbnail: toImagePayload(thumbnail),
      previewImages: previewImages.map(toImagePayload),
      price: validPrice,
      discountPrice: validDiscount,
      tags: allTags,
    };

    // Only send the category when it changed so an unchanged (now inactive) category doesn't block edits.
    if (!isEdit || categorySlug !== product?.categorySlug) payload.categorySlug = categorySlug;

    // On edit the existing private file is kept unless a new one was uploaded.
    if (file) {
      payload.file = { token: file.token, name: file.name, bytes: file.bytes, format: file.format };
    }

    setSubmitting(true);
    try {
      if (isEdit && product) {
        await api.patch<SellerProduct>(`/api/seller/products/${product.id}`, payload);
        toast.success("Product updated", {
          description: "Your changes were saved and the listing was sent back to admin review.",
        });
      } else {
        await api.post<SellerProduct>("/api/seller/products", payload);
        toast.success("Product submitted for review", {
          description: "It will appear in the marketplace as soon as an admin approves it.",
        });
      }
      router.push("/dashboard/seller/products");
    } catch (error) {
      const message = getErrorMessage(error, "We could not save your product. Please try again.");
      const mapped: FormErrors = {};
      if (error instanceof ApiError && error.errors?.length) {
        for (const issue of error.errors) {
          const key = issue.field.split(".")[0] as FieldKey;
          if (ERROR_KEYS.includes(key) && !mapped[key]) mapped[key] = issue.message;
        }
      }
      if (error instanceof ApiError && error.code === "INVALID_CATEGORY") {
        mapped.categorySlug = error.message;
      }
      if (Object.keys(mapped).length === 0) mapped.form = message;
      setErrors(mapped);
      toast.error(isEdit ? "Product not updated" : "Product not submitted", { description: message });
    } finally {
      setSubmitting(false);
    }
  };

  const busy = submitting || fileProgress !== null;
  const shownFile = file
    ? { name: file.name, bytes: file.bytes, format: file.format, isNew: true }
    : existingFile
      ? { ...existingFile, isNew: false }
      : null;

  return (
    <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      {/* ── Main column ─────────────────────────────────────────────── */}
      <div className="min-w-0 space-y-6">
        {errors.form ? (
          <div role="alert" className="rounded-2xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
            {errors.form}
          </div>
        ) : null}

        {/* Basics */}
        <section className="card-base p-5 sm:p-6" aria-labelledby="product-basics-heading">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-ink/15 bg-paper font-mono text-xs font-bold text-ink">
              01
            </span>
            <h2 id="product-basics-heading" className="font-display text-lg font-bold tracking-tight text-ink">
              Basics
            </h2>
          </div>
          <p className="mt-1.5 text-sm text-ink-muted">
            Clear names and honest descriptions help buyers find your product and know exactly what they&apos;re getting.
          </p>

          <div className="mt-5 space-y-5">
            <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_240px]">
              <div data-field="name">
                <Label htmlFor="product-name">Product name</Label>
                <Input
                  id="product-name"
                  name="name"
                  placeholder="e.g. Orbit — SaaS Landing Page Template"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    clearError("name");
                  }}
                  maxLength={120}
                  disabled={submitting}
                  aria-invalid={errors.name ? true : undefined}
                  autoComplete="off"
                />
                <div className="flex items-start justify-between gap-3">
                  <FieldError message={errors.name} />
                  <FieldHint>{name.trim().length}/120</FieldHint>
                </div>
              </div>
              <div data-field="categorySlug">
                <Label htmlFor="product-category">Category</Label>
                <Select
                  id="product-category"
                  name="categorySlug"
                  value={categorySlug}
                  onChange={(event) => {
                    setCategorySlug(event.target.value);
                    clearError("categorySlug");
                  }}
                  disabled={submitting}
                  aria-invalid={errors.categorySlug ? true : undefined}
                >
                  <option value="" disabled>
                    Choose a category…
                  </option>
                  {categoryOptions.map((category) => (
                    <option key={category.slug} value={category.slug}>
                      {category.name}
                    </option>
                  ))}
                </Select>
                <FieldError message={errors.categorySlug} />
              </div>
            </div>

            <div data-field="shortDescription">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="product-short">Short description</Label>
                <span className="mb-1.5 font-mono text-[10px] text-ink-muted">{shortDescription.trim().length}/240</span>
              </div>
              <Textarea
                id="product-short"
                name="shortDescription"
                rows={2}
                placeholder="One or two sentences shown on product cards and search results (20–240 characters)."
                value={shortDescription}
                onChange={(event) => {
                  setShortDescription(event.target.value);
                  clearError("shortDescription");
                }}
                maxLength={240}
                disabled={submitting}
                aria-invalid={errors.shortDescription ? true : undefined}
                className="min-h-[76px]"
              />
              <FieldError message={errors.shortDescription} />
            </div>

            <div data-field="fullDescription">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="product-full">Full description</Label>
                <span className="mb-1.5 font-mono text-[10px] text-ink-muted">{fullDescription.trim().length}/8000</span>
              </div>
              <Textarea
                id="product-full"
                name="fullDescription"
                rows={8}
                placeholder={
                  "Describe what's included, who it's for, the file structure, how to customise it and what buyers need to use it.\n\nBullet points work great:\n• 12 responsive pages\n• Figma source file included\n• Free lifetime updates"
                }
                value={fullDescription}
                onChange={(event) => {
                  setFullDescription(event.target.value);
                  clearError("fullDescription");
                }}
                maxLength={8000}
                disabled={submitting}
                aria-invalid={errors.fullDescription ? true : undefined}
                className="min-h-[180px]"
              />
              <FieldError message={errors.fullDescription} />
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section className="card-base p-5 sm:p-6" aria-labelledby="product-pricing-heading">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-ink/15 bg-paper font-mono text-xs font-bold text-ink">
              02
            </span>
            <h2 id="product-pricing-heading" className="font-display text-lg font-bold tracking-tight text-ink">
              Pricing
            </h2>
          </div>
          <p className="mt-1.5 text-sm text-ink-muted">
            Set a one-time price in USD. PixelMart keeps a 10% platform fee on each sale; you earn the rest.
          </p>

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div data-field="price">
              <Label htmlFor="product-price">Regular price (USD)</Label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm text-ink-muted" aria-hidden="true">
                  $
                </span>
                <Input
                  id="product-price"
                  name="price"
                  type="text"
                  inputMode="decimal"
                  placeholder="29.00"
                  value={priceInput}
                  onChange={(event) => {
                    setPriceInput(event.target.value);
                    clearError("price");
                    clearError("discountPrice");
                  }}
                  disabled={submitting}
                  aria-invalid={errors.price ? true : undefined}
                  className="pl-7 font-mono"
                  autoComplete="off"
                />
              </div>
              <FieldError message={errors.price} />
              <FieldHint>Minimum $1.00 · up to $100,000.00.</FieldHint>
            </div>
            <div data-field="discountPrice">
              <Label htmlFor="product-discount">
                Discount price <span className="font-normal text-ink-muted">(optional)</span>
              </Label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm text-ink-muted" aria-hidden="true">
                  $
                </span>
                <Input
                  id="product-discount"
                  name="discountPrice"
                  type="text"
                  inputMode="decimal"
                  placeholder="e.g. 19.00"
                  value={discountInput}
                  onChange={(event) => {
                    setDiscountInput(event.target.value);
                    clearError("discountPrice");
                  }}
                  disabled={submitting}
                  aria-invalid={errors.discountPrice ? true : undefined}
                  className="pl-7 font-mono"
                  autoComplete="off"
                />
              </div>
              <FieldError message={errors.discountPrice} />
              <FieldHint>Must be lower than the regular price. Leave blank for no sale.</FieldHint>
            </div>
          </div>

          {pricePreview ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ink/10 bg-paper px-4 py-3">
              <div className="flex items-center gap-2 text-sm text-ink-muted">
                <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
                Buyers will see
              </div>
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="font-display text-xl font-bold leading-none tracking-tight text-ink">
                  {formatUsd(pricePreview.effective)}
                </span>
                {pricePreview.percent > 0 ? (
                  <>
                    <span className="font-mono text-xs text-ink-muted line-through">{formatUsd(priceCents || 0)}</span>
                    <span className="inline-flex items-center rounded-full border border-ink/15 bg-lime px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wide text-ink">
                      -{pricePreview.percent}%
                    </span>
                  </>
                ) : (
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                    No discount
                  </span>
                )}
              </div>
            </div>
          ) : null}
        </section>

        {/* Media */}
        <section className="card-base p-5 sm:p-6" aria-labelledby="product-media-heading">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-ink/15 bg-paper font-mono text-xs font-bold text-ink">
              03
            </span>
            <h2 id="product-media-heading" className="font-display text-lg font-bold tracking-tight text-ink">
              Media
            </h2>
          </div>
          <p className="mt-1.5 text-sm text-ink-muted">
            Upload a thumbnail and up to {MAX_PREVIEW_IMAGES} preview images (JPG, PNG, WebP or GIF, up to{" "}
            {formatBytes(MAX_IMAGE_BYTES)} each). A 4:3 thumbnail looks best in the catalog.
          </p>

          {/* Thumbnail */}
          <div className="mt-5" data-field="thumbnail">
            <Label>Thumbnail</Label>
            <div className="grid gap-4 sm:grid-cols-[minmax(0,280px)_minmax(0,1fr)]">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-line bg-paper">
                {thumbnail?.url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={thumbnail.url} alt="Thumbnail preview" className="h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center">
                    <ImagePlus className="h-7 w-7 text-ink-muted" aria-hidden="true" />
                    <span className="text-xs leading-relaxed text-ink-muted">
                      Your thumbnail appears on product cards, search results and the home page.
                    </span>
                  </span>
                )}
                {uploadingThumb ? (
                  <span className="absolute inset-0 flex items-center justify-center bg-ink/50 text-xs font-semibold text-paper">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                    Uploading…
                  </span>
                ) : null}
              </div>

              <div className="space-y-3">
                <input
                  ref={thumbInputRef}
                  type="file"
                  accept={IMAGE_ACCEPT}
                  className="sr-only"
                  tabIndex={-1}
                  aria-hidden="true"
                  onChange={(event) => void handleThumbnailFile(event)}
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={uploadingThumb}
                    disabled={submitting}
                    onClick={() => thumbInputRef.current?.click()}
                  >
                    {!uploadingThumb ? <Upload className="h-4 w-4" aria-hidden="true" /> : null}
                    {thumbnail?.url ? "Replace image" : "Upload image"}
                  </Button>
                  {thumbnail?.url ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={submitting || uploadingThumb}
                      onClick={() => {
                        setThumbnail(null);
                        clearError("thumbnail");
                      }}
                      className="text-ink-muted hover:text-danger"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      Remove
                    </Button>
                  ) : null}
                </div>
                <div className="rounded-xl border border-line bg-paper/60 p-3">
                  <Label htmlFor="product-thumbnail-url" className="flex items-center gap-1.5 text-xs">
                    <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Or paste an image URL
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      id="product-thumbnail-url"
                      name="thumbnailUrl"
                      type="url"
                      inputMode="url"
                      placeholder="https://example.com/cover.jpg"
                      value={thumbUrlInput}
                      onChange={(event) => setThumbUrlInput(event.target.value)}
                      disabled={submitting}
                      className="h-9 text-sm"
                      autoComplete="off"
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={applyThumbnailUrl}
                      disabled={submitting || !thumbUrlInput.trim()}
                      className="shrink-0"
                    >
                      Use URL
                    </Button>
                  </div>
                </div>
              </div>
            </div>
            <FieldError message={errors.thumbnail} />
          </div>

          {/* Preview images */}
          <div className="mt-6 border-t border-line pt-5" data-field="previewImages">
            <div className="flex items-center justify-between gap-2">
              <Label>
                Preview images <span className="font-normal text-ink-muted">(optional)</span>
              </Label>
              <span className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                {previewImages.length}/{MAX_PREVIEW_IMAGES} added
              </span>
            </div>

            {previewImages.length > 0 ? (
              <ul className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {previewImages.map((image, index) => (
                  <li key={image.url} className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-line bg-paper">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={image.url} alt={`Preview ${index + 1}`} className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removePreview(image.url)}
                      disabled={submitting}
                      aria-label={`Remove preview image ${index + 1}`}
                      className="absolute right-1.5 top-1.5 inline-flex h-7 w-7 items-center justify-center rounded-lg border border-ink/20 bg-surface/95 text-ink-muted shadow-hard-sm transition-colors hover:border-ink hover:text-danger"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <span className="absolute bottom-1.5 left-1.5 rounded-md border border-ink bg-ink px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-paper">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 rounded-xl border border-dashed border-ink/20 bg-paper/60 px-4 py-4 text-center text-sm text-ink-muted">
                No preview images yet. Show screenshots, pages or file contents to build buyer confidence.
              </p>
            )}

            {previewImages.length < MAX_PREVIEW_IMAGES ? (
              <div className="mt-3 flex flex-col gap-3 rounded-xl border border-line bg-paper/60 p-3 sm:flex-row sm:items-end">
                <input
                  ref={previewInputRef}
                  type="file"
                  accept={IMAGE_ACCEPT}
                  multiple
                  className="sr-only"
                  tabIndex={-1}
                  aria-hidden="true"
                  onChange={(event) => void handlePreviewFiles(event)}
                />
                <Button
                  variant="secondary"
                  size="sm"
                  loading={uploadingPreviews}
                  disabled={submitting}
                  onClick={() => previewInputRef.current?.click()}
                  className="shrink-0"
                >
                  {!uploadingPreviews ? <Upload className="h-4 w-4" aria-hidden="true" /> : null}
                  Upload previews
                </Button>
                <div className="flex min-w-0 flex-1 gap-2">
                  <Input
                    type="url"
                    inputMode="url"
                    placeholder="…or paste an image URL"
                    aria-label="Preview image URL"
                    value={previewUrlInput}
                    onChange={(event) => setPreviewUrlInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        applyPreviewUrl();
                      }
                    }}
                    disabled={submitting}
                    className="h-9 text-sm"
                    autoComplete="off"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={applyPreviewUrl}
                    disabled={submitting || !previewUrlInput.trim()}
                    className="shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add
                  </Button>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-xs leading-relaxed text-ink-muted">
                You&apos;ve added the maximum of {MAX_PREVIEW_IMAGES} preview images. Remove one to add another.
              </p>
            )}
            <FieldError message={errors.previewImages} />
          </div>
        </section>

        {/* Digital file */}
        <section className="card-base p-5 sm:p-6" aria-labelledby="product-file-heading">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-ink/15 bg-paper font-mono text-xs font-bold text-ink">
              04
            </span>
            <h2 id="product-file-heading" className="font-display text-lg font-bold tracking-tight text-ink">
              Digital product file
            </h2>
          </div>
          <p className="mt-1.5 text-sm text-ink-muted">
            The file buyers download after purchase. It&apos;s stored privately and delivered through signed links that
            expire after 5 minutes — it is never publicly accessible.
          </p>

          <div className="mt-5" data-field="file">
            <input
              ref={fileInputRef}
              type="file"
              accept={FILE_ACCEPT}
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(event) => void handleProductFile(event)}
            />

            {fileProgress !== null ? (
              <div className="rounded-xl border border-ink/15 bg-paper p-4" role="status" aria-live="polite">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="inline-flex items-center gap-2 font-medium text-ink">
                    <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
                    Uploading your file securely…
                  </span>
                  <span className="font-mono text-xs font-semibold text-ink">{fileProgress}%</span>
                </div>
                <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full border border-ink/15 bg-surface">
                  <div
                    className="h-full rounded-full bg-primary transition-[width] duration-200"
                    style={{ width: `${fileProgress}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-ink-muted">Keep this tab open until the upload completes.</p>
              </div>
            ) : shownFile ? (
              <div
                className={cn(
                  "flex flex-col gap-4 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between",
                  file ? "border-success/30 bg-success/10" : "border-line bg-paper",
                )}
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <span
                    className={cn(
                      "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border",
                      file ? "border-success/30 bg-success/15 text-success" : "border-ink/15 bg-surface text-ink",
                    )}
                  >
                    {file ? <CheckCircle2 className="h-5 w-5" aria-hidden="true" /> : <FileArchive className="h-5 w-5" aria-hidden="true" />}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-medium text-ink" title={shownFile.name}>
                      {shownFile.name}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-ink-muted">
                      .{shownFile.format.toUpperCase()} · {formatBytes(shownFile.bytes)} ·{" "}
                      {file ? "New file ready — saved when you submit" : "Current file · kept unless you replace it"}
                    </p>
                  </div>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={submitting}
                  onClick={() => fileInputRef.current?.click()}
                  className="shrink-0"
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  {file ? "Choose another file" : "Replace file"}
                </Button>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-ink/25 bg-paper/60 px-5 py-7 text-center">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-ink/15 bg-surface text-ink">
                  <Upload className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="mt-3 font-display text-base font-bold tracking-tight text-ink">Upload the product file</p>
                <p className="mt-1 max-w-md text-sm leading-relaxed text-ink-muted">
                  Accepted formats: {FILE_TYPES.map((type) => `.${type}`).join(", ")} · up to{" "}
                  {formatBytes(MAX_PRODUCT_FILE_BYTES)}. You&apos;ll see live upload progress.
                </p>
                <Button variant="primary" size="sm" className="mt-4" disabled={submitting} onClick={() => fileInputRef.current?.click()}>
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  Choose file
                </Button>
              </div>
            )}
            <FieldError message={errors.file} />
            {shownFile ? (
              <FieldHint>
                File type (.{shownFile.format.toUpperCase()}) and size ({formatBytes(shownFile.bytes)}) are detected
                automatically from your upload.
              </FieldHint>
            ) : null}
          </div>
        </section>

        {/* Tags */}
        <section className="card-base p-5 sm:p-6" aria-labelledby="product-tags-heading">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-ink/15 bg-paper font-mono text-xs font-bold text-ink">
              05
            </span>
            <h2 id="product-tags-heading" className="font-display text-lg font-bold tracking-tight text-ink">
              Tags
            </h2>
          </div>
          <p className="mt-1.5 text-sm text-ink-muted">
            Add 1–8 short tags that describe your product (2–24 characters each). Press Enter or comma to add each tag.
          </p>

          <div className="mt-5" data-field="tags">
            {tags.length > 0 ? (
              <ul className="mb-3 flex flex-wrap gap-2" aria-label="Selected tags">
                {tags.map((tag) => (
                  <li
                    key={tag}
                    className="inline-flex items-center gap-1.5 rounded-full border border-ink/20 bg-paper py-1 pl-3 pr-1.5 text-sm font-medium text-ink"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => removeTag(tag)}
                      disabled={submitting}
                      aria-label={`Remove tag ${tag}`}
                      className="inline-flex h-5 w-5 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-ink hover:text-paper"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="flex gap-2">
              <Input
                id="product-tags"
                name="tags"
                placeholder={tags.length >= 8 ? "Maximum of 8 tags reached" : "e.g. nextjs, dashboard, tailwind"}
                value={tagInput}
                onChange={(event) => {
                  setTagInput(event.target.value);
                  clearError("tags");
                }}
                onKeyDown={handleTagKeyDown}
                disabled={submitting || tags.length >= 8}
                aria-invalid={errors.tags ? true : undefined}
                autoComplete="off"
                className="sm:max-w-md"
              />
              <Button
                variant="secondary"
                size="md"
                onClick={() => addTags(tagInput)}
                disabled={submitting || !tagInput.trim() || tags.length >= 8}
                className="shrink-0"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add tag
              </Button>
            </div>
            <div className="flex items-start justify-between gap-3">
              <FieldError message={errors.tags} />
              <FieldHint>{tags.length}/8 tags</FieldHint>
            </div>
          </div>
        </section>
      </div>

      {/* ── Sidebar ─────────────────────────────────────────────────── */}
      <aside className="space-y-5 xl:sticky xl:top-[88px] xl:h-fit">
        <div className="card-base p-5">
          <h2 className="font-display text-lg font-bold tracking-tight text-ink">
            {isEdit ? "Save changes" : "Ready to submit?"}
          </h2>
          {isEdit ? (
            <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-warning/30 bg-warning/10 px-3.5 py-3 text-xs leading-relaxed text-ink">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
              <span>
                Saving sends this product back to <strong className="font-semibold">pending review</strong>. Buyers who
                already purchased keep access to the files they downloaded.
              </span>
            </div>
          ) : (
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
              New listings are reviewed by an admin before they go live. You can keep editing while it&apos;s pending.
            </p>
          )}

          <dl className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-muted">Category</dt>
              <dd className="max-w-[60%] truncate text-right font-medium text-ink">
                {categoryOptions.find((category) => category.slug === categorySlug)?.name || "Not chosen"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-muted">Buyer pays</dt>
              <dd className="font-mono font-semibold text-ink">
                {pricePreview ? formatUsd(pricePreview.effective) : "—"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-muted">Preview images</dt>
              <dd className="font-mono text-xs font-semibold text-ink">
                {previewImages.length}/{MAX_PREVIEW_IMAGES}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-muted">Product file</dt>
              <dd className="max-w-[60%] truncate text-right font-mono text-xs font-semibold text-ink">
                {shownFile ? `.${shownFile.format.toUpperCase()} · ${formatBytes(shownFile.bytes)}` : "Not uploaded"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-muted">Tags</dt>
              <dd className="font-mono text-xs font-semibold text-ink">{tags.length}/8</dd>
            </div>
          </dl>

          <Button type="submit" variant="primary" size="lg" className="mt-5 w-full" loading={submitting} disabled={busy}>
            {!submitting ? <Save className="h-4 w-4" aria-hidden="true" /> : null}
            {submitting
              ? isEdit
                ? "Saving changes…"
                : "Submitting product…"
              : isEdit
                ? "Save & resubmit for review"
                : "Submit for review"}
          </Button>
          <Link
            href="/dashboard/seller/products"
            className={cn(buttonVariants({ variant: "ghost", size: "md" }), "mt-2 w-full", busy && "pointer-events-none opacity-50")}
          >
            Cancel
          </Link>
          {fileProgress !== null ? (
            <p className="mt-2 text-center text-xs text-ink-muted" role="status">
              Waiting for the file upload to finish…
            </p>
          ) : null}
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-ink bg-ink p-5 text-paper shadow-hard">
          <div className="pixel-grid-dark pointer-events-none absolute inset-0" aria-hidden="true" />
          <div className="relative">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-lime/40 bg-lime text-ink">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-display text-lg font-bold leading-tight tracking-tight">What reviewers look for</p>
            <ul className="mt-3 space-y-2.5 text-sm text-paper/75">
              {[
                "A specific, honest product name and description.",
                "A clear 4:3 thumbnail and screenshots of what's inside.",
                "A clean, working file in one of the accepted formats.",
                "Accurate tags so the right buyers can find it.",
              ].map((tip) => (
                <li key={tip} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-lime" aria-hidden="true" />
                  <span className="leading-relaxed">{tip}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 border-t border-paper/15 pt-3 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-lime">
              Platform fee 10% · you keep 90%
            </p>
          </div>
        </div>
      </aside>
    </form>
  );
}

export default ProductForm;
