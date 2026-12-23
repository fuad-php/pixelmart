export const formatUsd = (cents: number | null | undefined, { compact = false }: { compact?: boolean } = {}) => {
  const value = (Number(cents) || 0) / 100;
  if (compact && Number.isInteger(value)) return `$${value}`;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: compact && Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
};

export const formatNumber = (value: number | null | undefined) =>
  new Intl.NumberFormat("en-US").format(Number(value) || 0);

export const formatCompact = (value: number | null | undefined) =>
  new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(Number(value) || 0);

export const formatBytes = (bytes: number | null | undefined) => {
  const value = Number(bytes) || 0;
  if (value <= 0) return "—";
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(0)} KB`;
  if (value < 1024 * 1024 * 1024) return `${(value / (1024 * 1024)).toFixed(value >= 10 * 1024 * 1024 ? 0 : 1)} MB`;
  return `${(value / (1024 * 1024 * 1024)).toFixed(2)} GB`;
};

export const formatDate = (value: string | Date | null | undefined, opts: Intl.DateTimeFormatOptions = {}) => {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", ...opts });
};

export const formatDateTime = (value: string | Date | null | undefined) => {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

export const timeAgo = (value: string | Date | null | undefined) => {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (Number.isNaN(seconds)) return "—";
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
};

export const discountPercent = (price: number, discountPrice: number | null | undefined) => {
  if (!discountPrice || discountPrice >= price) return 0;
  return Math.round(((price - discountPrice) / price) * 100);
};

export const initials = (name?: string | null) => {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "PM";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export const titleCase = (value?: string | null) =>
  String(value || "")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());

export const pluralize = (count: number, singular: string, plural = `${singular}s`) =>
  `${formatNumber(count)} ${count === 1 ? singular : plural}`;

export const tintClasses: Record<string, string> = {
  mint: "bg-mint text-ink",
  butter: "bg-butter text-ink",
  blush: "bg-blush text-ink",
  sky: "bg-sky text-ink",
  lilac: "bg-lilac text-ink",
  peach: "bg-peach text-ink",
};

export const categoryTint = (slug?: string) => {
  const map: Record<string, keyof typeof tintClasses> = {
    "website-templates": "sky",
    "ui-kits": "lilac",
    "source-code": "mint",
    graphics: "butter",
    illustrations: "blush",
    ebooks: "peach",
    "presentation-templates": "mint",
    "audio-video": "lilac",
  };
  return tintClasses[(slug && map[slug]) || "mint"] || tintClasses.mint;
};

export const roleDashboard = (role?: string | null) => {
  if (role === "admin") return "/dashboard/admin";
  if (role === "seller") return "/dashboard/seller";
  return "/dashboard/buyer";
};

export const roleLabel = (role?: string | null) => {
  if (role === "admin") return "Admin";
  if (role === "seller") return "Seller";
  return "Buyer";
};
