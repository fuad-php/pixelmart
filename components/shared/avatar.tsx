import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface AvatarProps {
  name?: string | null;
  src?: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}

const SIZES = {
  xs: "h-7 w-7 text-[10px]",
  sm: "h-9 w-9 text-xs",
  md: "h-11 w-11 text-sm",
  lg: "h-16 w-16 text-lg",
  xl: "h-24 w-24 text-2xl",
};

const TONES = ["bg-sky text-ink", "bg-mint text-ink", "bg-butter text-ink", "bg-blush text-ink", "bg-lilac text-ink", "bg-peach text-ink"];

const toneFor = (name?: string | null) => {
  const text = String(name || "PixelMart");
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  return TONES[hash % TONES.length];
};

/** Avatar with graceful fallback to tinted initials when no image is set. */
export function Avatar({ name, src, size = "md", className }: AvatarProps) {
  const label = name || "PixelMart user";
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-ink/15 font-mono font-bold uppercase",
        SIZES[size],
        !src ? toneFor(name) : "bg-paper",
        className,
      )}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={label} className="h-full w-full object-cover" loading="lazy" referrerPolicy="no-referrer" />
      ) : (
        <span aria-hidden="true">{initials(name)}</span>
      )}
    </span>
  );
}

export default Avatar;
