"use client";

import { useEffect, useState } from "react";

/** Shown when the first API call takes longer than 3 seconds (e.g. cold-starting API). */
export function ServerWakeIndicator() {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<boolean>).detail;
      setSlow(Boolean(detail));
    };
    window.addEventListener("pixelmart:api-slow", handler);
    return () => window.removeEventListener("pixelmart:api-slow", handler);
  }, []);

  if (!slow) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 left-1/2 z-[120] flex -translate-x-1/2 items-center gap-3 rounded-full border border-ink bg-ink px-4 py-2.5 text-sm font-medium text-paper shadow-hard"
    >
      <span className="flex gap-1" aria-hidden="true">
        <span className="h-2 w-2 animate-pixel-pulse bg-lime [animation-delay:0ms]" />
        <span className="h-2 w-2 animate-pixel-pulse bg-lime [animation-delay:150ms]" />
        <span className="h-2 w-2 animate-pixel-pulse bg-lime [animation-delay:300ms]" />
      </span>
      Waking up the API — the first request can take a few seconds…
    </div>
  );
}

export default ServerWakeIndicator;
