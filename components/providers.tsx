"use client";

import { useEffect } from "react";
import { Toaster } from "sonner";
import { ServerWakeIndicator } from "@/components/server-wake-indicator";
import { useCartStore } from "@/lib/cart-store";
import { useCompareStore } from "@/lib/compare-store";

export function Providers({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Rehydrate persisted stores after mount to avoid SSR/client hydration mismatches.
    void useCartStore.persist.rehydrate();
    void useCompareStore.persist.rehydrate();
  }, []);

  return (
    <>
      {children}
      <ServerWakeIndicator />
      <Toaster
        position="top-center"
        theme="light"
        closeButton
        toastOptions={{
          style: {
            background: "#ffffff",
            color: "#151515",
            border: "1px solid #151515",
          },
          className: "font-sans",
        }}
      />
    </>
  );
}

export default Providers;
