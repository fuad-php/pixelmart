"use client";

import { API_URL, ApiError, clearTokenCache, getAuthToken } from "./api";

export interface UploadProgressOptions {
  /** Called with an integer percentage between 0 and 100 while the file is sent. */
  onProgress?: (percent: number) => void;
  /** AbortSignal to cancel the upload (e.g. when the form unmounts). */
  signal?: AbortSignal;
}

interface RawEnvelope<T> {
  success?: boolean;
  data?: T;
  message?: string;
  code?: string;
  errors?: { field: string; message: string }[];
}

/**
 * Multipart upload over XMLHttpRequest so large product files can report real
 * upload progress (fetch has no upload progress event in browsers).
 *
 * Uses the same JWT + envelope conventions as `api.upload`, including a single
 * token refresh retry on 401 and the blocked-account redirect.
 */
export const uploadWithProgress = <T>(
  path: string,
  formData: FormData,
  { onProgress, signal }: UploadProgressOptions = {},
): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    let refreshed = false;

    const send = async () => {
      let token: string;
      try {
        token = await getAuthToken(refreshed);
      } catch (error) {
        reject(error instanceof ApiError ? error : new ApiError(401, "Please sign in to continue.", "NO_SESSION"));
        return;
      }

      const xhr = new XMLHttpRequest();
      xhr.open("POST", `${API_URL}${path}`);
      xhr.setRequestHeader("Accept", "application/json");
      xhr.setRequestHeader("Authorization", `Bearer ${token}`);
      xhr.timeout = 120_000;
      xhr.responseType = "text";

      const onAbort = () => xhr.abort();
      if (signal) {
        if (signal.aborted) {
          reject(new ApiError(0, "Upload cancelled.", "ABORTED"));
          return;
        }
        signal.addEventListener("abort", onAbort, { once: true });
      }
      const cleanup = () => signal?.removeEventListener("abort", onAbort);

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && onProgress) {
          onProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)));
        }
      };

      xhr.onerror = () => {
        cleanup();
        reject(new ApiError(0, "The upload could not reach the PixelMart API. Check your connection and try again.", "NETWORK_ERROR"));
      };
      xhr.ontimeout = () => {
        cleanup();
        reject(new ApiError(408, "The upload took too long. Please try again.", "TIMEOUT"));
      };
      xhr.onabort = () => {
        cleanup();
        reject(new ApiError(0, "Upload cancelled.", "ABORTED"));
      };
      xhr.onload = () => {
        cleanup();
        let payload: RawEnvelope<T> | null = null;
        try {
          payload = JSON.parse(xhr.responseText) as RawEnvelope<T>;
        } catch {
          payload = null;
        }

        if (xhr.status === 401 && !refreshed) {
          refreshed = true;
          clearTokenCache();
          void send();
          return;
        }

        if (xhr.status >= 200 && xhr.status < 300) {
          if (onProgress) onProgress(100);
          resolve(payload?.data as T);
          return;
        }

        const code = payload?.code || "ERROR";
        const message = payload?.message || `Upload failed (${xhr.status}). Please try again.`;
        if (code === "ACCOUNT_BLOCKED") {
          clearTokenCache();
          if (typeof window !== "undefined" && !window.location.pathname.startsWith("/account-blocked")) {
            // Full navigation (not router.push) so cached client state and tokens are wiped.
            // eslint-disable-next-line @next/next/no-location-assign-relative-destination
            window.location.assign("/account-blocked");
          }
        }
        if (xhr.status === 401) clearTokenCache();
        reject(new ApiError(xhr.status, message, code, payload?.errors));
      };

      xhr.send(formData);
    };

    void send();
  });

export default uploadWithProgress;
