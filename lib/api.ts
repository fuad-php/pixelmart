"use client";

import { authClient } from "./auth-client";
import type { Meta } from "./types";
import { sleep } from "./utils";

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000").replace(/\/$/, "");

export class ApiError extends Error {
  status: number;
  code: string;
  errors?: { field: string; message: string }[];

  constructor(status: number, message: string, code = "ERROR", errors?: { field: string; message: string }[]) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

export interface ApiEnvelope<T> {
  data: T;
  meta?: Meta;
  message?: string;
}

type QueryValue = string | number | boolean | null | undefined;

/** Builds `path?query` while dropping empty values. */
export const withQuery = (path: string, query: Record<string, QueryValue> = {}) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue;
    params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
};

// ── JWT cache ─────────────────────────────────────────────────────────
// JWTs from Better Auth's jwt plugin live for 15 minutes. We cache the token in
// memory and refresh it shortly before expiry (or immediately after a 401).
let tokenCache: { token: string; expiresAt: number } | null = null;

export const clearTokenCache = () => {
  tokenCache = null;
};

const jwtExpiry = (token: string) => {
  try {
    const part = token.split(".")[1];
    const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const payload = JSON.parse(atob(padded)) as { exp?: number };
    if (typeof payload.exp === "number") return payload.exp * 1000;
  } catch {
    // ignore malformed payloads — fall through to the conservative default
  }
  return Date.now() + 10 * 60 * 1000;
};

const getToken = async (force = false): Promise<string> => {
  if (!force && tokenCache && tokenCache.expiresAt - 20_000 > Date.now()) {
    return tokenCache.token;
  }

  try {
    const result = await authClient.token();
    const token = result?.data?.token;
    if (result?.error || !token) {
      throw new ApiError(401, "Please sign in to continue.", "NO_SESSION");
    }
    tokenCache = { token, expiresAt: jwtExpiry(token) };
    return token;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(401, "Please sign in to continue.", "NO_SESSION");
  }
};

// ── "Waking the API" indicator (Render free tier cold starts) ─────────
/** Returns a short-lived API JWT (refreshing the in-memory cache when needed). Used by the XHR uploader. */
export const getAuthToken = (force = false): Promise<string> => getToken(force);

let slowTimer: ReturnType<typeof setTimeout> | null = null;
let slowCount = 0;

const notifySlow = (slow: boolean) => {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("pixelmart:api-slow", { detail: slow }));
};

const startSlowWatch = () => {
  if (typeof window === "undefined") return;
  slowCount += 1;
  if (slowCount === 1) {
    slowTimer = setTimeout(() => notifySlow(true), 3000);
  }
};

const endSlowWatch = () => {
  if (typeof window === "undefined") return;
  slowCount = Math.max(0, slowCount - 1);
  if (slowCount === 0) {
    if (slowTimer) clearTimeout(slowTimer);
    slowTimer = null;
    notifySlow(false);
  }
};

type AuthMode = "required" | "optional" | "none";

export interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  auth?: AuthMode;
  headers?: Record<string, string>;
  timeoutMs?: number;
}

const request = async <T>(path: string, options: RequestOptions = {}): Promise<ApiEnvelope<T>> => {
  const { method = "GET", body, auth = "required", headers = {}, timeoutMs = 20_000 } = options;

  // Reads are retried once on network errors / gateway hiccups; writes are not
  // (so a checkout can never be created twice by an automatic retry).
  const maxAttempts = method === "GET" ? 2 : 1;
  let netAttempt = 0;
  let refreshedToken = false;

  startSlowWatch();
  try {
    for (;;) {
      let token: string | null = null;
      if (auth !== "none") {
        try {
          token = await getToken(refreshedToken);
        } catch (error) {
          if (auth === "required") throw error;
        }
      }

      const isForm = typeof FormData !== "undefined" && body instanceof FormData;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      let response: Response;
      try {
        response = await fetch(`${API_URL}${path}`, {
          method,
          headers: {
            Accept: "application/json",
            ...(body !== undefined && !isForm ? { "Content-Type": "application/json" } : {}),
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...headers,
          },
          body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
          signal: controller.signal,
          cache: "no-store",
        });
      } catch (error) {
        clearTimeout(timer);
        const aborted = (error as Error)?.name === "AbortError";
        if (aborted) {
          throw new ApiError(408, "The request took too long. Please check your connection and try again.", "TIMEOUT");
        }
        if (netAttempt < maxAttempts - 1) {
          netAttempt += 1;
          await sleep(700);
          continue;
        }
        throw new ApiError(
          0,
          "We could not reach the PixelMart API. The server may be waking up — please try again in a moment.",
          "NETWORK_ERROR",
        );
      }
      clearTimeout(timer);

      if ([502, 503, 504].includes(response.status) && netAttempt < maxAttempts - 1) {
        netAttempt += 1;
        await sleep(700);
        continue;
      }

      let payload: {
        success?: boolean;
        data?: T;
        meta?: Meta;
        message?: string;
        code?: string;
        errors?: { field: string; message: string }[];
      } | null = null;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }

      if (response.status === 401 && auth === "required" && !refreshedToken) {
        // The JWT may have expired or the JWKS rotated: fetch a fresh token once.
        refreshedToken = true;
        clearTokenCache();
        continue;
      }

      if (!response.ok) {
        const code = payload?.code || "ERROR";
        const message = payload?.message || `Request failed (${response.status}). Please try again.`;

        if (code === "ACCOUNT_BLOCKED") {
          clearTokenCache();
          if (typeof window !== "undefined" && !window.location.pathname.startsWith("/account-blocked")) {
            // Full navigation (not router.push) so cached client state and tokens are wiped.
            // eslint-disable-next-line @next/next/no-location-assign-relative-destination
            window.location.assign("/account-blocked");
          }
        }
        if (response.status === 401) clearTokenCache();

        throw new ApiError(response.status, message, code, payload?.errors);
      }

      return { data: payload?.data as T, meta: payload?.meta, message: payload?.message };
    }
  } finally {
    endSlowWatch();
  }
};

export const api = {
  get: <T>(path: string, options: Omit<RequestOptions, "method" | "body"> = {}) =>
    request<T>(path, { ...options, method: "GET" }),
  post: <T>(path: string, body?: unknown, options: Omit<RequestOptions, "method" | "body"> = {}) =>
    request<T>(path, { ...options, method: "POST", body }),
  patch: <T>(path: string, body?: unknown, options: Omit<RequestOptions, "method" | "body"> = {}) =>
    request<T>(path, { ...options, method: "PATCH", body }),
  put: <T>(path: string, body?: unknown, options: Omit<RequestOptions, "method" | "body"> = {}) =>
    request<T>(path, { ...options, method: "PUT", body }),
  delete: <T>(path: string, body?: unknown, options: Omit<RequestOptions, "method" | "body"> = {}) =>
    request<T>(path, { ...options, method: "DELETE", body }),
  upload: <T>(path: string, formData: FormData, options: Omit<RequestOptions, "method" | "body"> = {}) =>
    request<T>(path, { ...options, method: "POST", body: formData, timeoutMs: 60_000 }),
};

export default api;
