import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Only allow same-origin relative redirects (prevents open redirects via ?redirect=). */
export const safeRedirectPath = (value: string | null | undefined, fallback = "/") => {
  if (!value) return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
};

export const isValidUrl = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const getErrorMessage = (error: unknown, fallback = "Something went wrong. Please try again.") => {
  if (error && typeof error === "object" && "message" in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message.trim()) return message;
  }
  return fallback;
};

/** Flattens API validation errors into a `{ field: message }` map for inline form errors. */
export const fieldErrorsFrom = (error: unknown): Record<string, string> => {
  const map: Record<string, string> = {};
  if (error && typeof error === "object" && "errors" in error) {
    const list = (error as { errors?: { field?: string; message?: string }[] }).errors;
    if (Array.isArray(list)) {
      for (const item of list) {
        if (item?.field && item?.message && !map[item.field]) map[item.field] = item.message;
      }
    }
  }
  return map;
};

/** Password checklist used on the register form (mirrors the Better Auth hook). */
export const passwordChecks = (password: string) => ({
  length: password.length >= 6,
  upper: /[A-Z]/.test(password),
  lower: /[a-z]/.test(password),
});
