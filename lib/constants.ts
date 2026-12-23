import type { Category } from "./types";

export const SITE = {
  name: "PixelMart",
  tagline: "Digital products, spec'd to ship.",
  description:
    "A multi-vendor marketplace for launch-ready website templates, UI kits, source code, graphics, illustrations, e-books and more — with secure Stripe checkout, instant downloads and AI-powered discovery.",
  email: "hello@pixelmart.dev",
  supportEmail: "support@pixelmart.dev",
} as const;

export const FILE_TYPES = ["zip", "pdf", "fig", "sketch", "psd", "ai", "xd", "epub"] as const;

export const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "best_selling", label: "Best selling" },
  { value: "top_rated", label: "Top rated" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
] as const;

export const RATING_OPTIONS = [
  { value: "", label: "Any rating" },
  { value: "4", label: "4★ & up" },
  { value: "3", label: "3★ & up" },
  { value: "2", label: "2★ & up" },
] as const;

export const PRICE_PRESETS = [
  { label: "Under $20", min: "", max: "20" },
  { label: "$20 – $40", min: "20", max: "40" },
  { label: "$40 – $60", min: "40", max: "60" },
  { label: "$60+", min: "60", max: "" },
] as const;

export const AI_SUGGESTIONS = [
  "Figma dashboard kit under $30",
  "Next.js starter template",
  "E-book for beginners",
  "Textures for a brand board",
  "Lo-fi loops for a study stream",
] as const;

export const MAX_PRODUCT_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_PREVIEW_IMAGES = 4;
export const PRODUCT_PAGE_LIMIT = 12;

/** Shown immediately while `/api/categories` loads (or if the API is unreachable). */
export const FALLBACK_CATEGORIES: Category[] = [
  { id: "website-templates", name: "Website Templates", slug: "website-templates", description: "Launch-ready sites and landing pages", tint: "sky", active: true },
  { id: "ui-kits", name: "UI Kits", slug: "ui-kits", description: "Design systems and component libraries", tint: "lilac", active: true },
  { id: "source-code", name: "Source Code", slug: "source-code", description: "Starter kits, scripts and full apps", tint: "mint", active: true },
  { id: "graphics", name: "Graphics", slug: "graphics", description: "Mockups, icons and brand assets", tint: "butter", active: true },
  { id: "illustrations", name: "Illustrations", slug: "illustrations", description: "Hand-crafted illustration packs", tint: "blush", active: true },
  { id: "ebooks", name: "E-books", slug: "ebooks", description: "Guides, playbooks and workbooks", tint: "peach", active: true },
  { id: "presentation-templates", name: "Presentation Templates", slug: "presentation-templates", description: "Pitch decks and slide systems", tint: "mint", active: true },
  { id: "audio-video", name: "Audio & Video", slug: "audio-video", description: "Motion presets, LUTs and sound kits", tint: "lilac", active: true },
];

export const TINTS = ["sky", "lilac", "mint", "butter", "blush", "peach"] as const;

export const SOCIAL_LINKS = [
  { name: "X (Twitter)", href: "https://x.com/pixelmart", kind: "x" as const },
  { name: "GitHub", href: "https://github.com/pixelmart", kind: "github" as const },
  { name: "LinkedIn", href: "https://www.linkedin.com/company/pixelmart", kind: "linkedin" as const },
  { name: "Dribbble", href: "https://dribbble.com/pixelmart", kind: "dribbble" as const },
];

export const DEMO_ACCOUNTS = [
  { label: "Buyer", email: "buyer1@pixelmart.dev", password: "Buyer@123" },
  { label: "Seller", email: "seller1@pixelmart.dev", password: "Seller@123" },
  { label: "Admin", email: "admin@pixelmart.dev", password: "Admin@123" },
] as const;
