"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export interface CompareItem {
  productId: string;
  slug: string;
  name: string;
  thumbnail: string;
  price: number;
  effectivePrice: number;
  discountPrice: number | null;
  categoryName: string;
  categorySlug: string;
  fileType: string;
  fileSize: number;
  ratingAvg: number;
  ratingCount: number;
  totalSales: number;
  sellerName: string;
  sellerVerified: boolean;
}

interface CompareState {
  items: CompareItem[];
  hydrated: boolean;
  addItem: (item: CompareItem) => void;
  removeItem: (productId: string) => void;
  clear: () => void;
}

export const MAX_COMPARE = 3;

/** Side-by-side product comparison (up to 3 products), persisted in localStorage. */
export const useCompareStore = create<CompareState>()(
  persist(
    (set) => ({
      items: [],
      hydrated: false,
      addItem: (item) =>
        set((state) => {
          if (state.items.some((existing) => existing.productId === item.productId)) return state;
          if (state.items.length >= MAX_COMPARE) return state;
          return { items: [...state.items, item] };
        }),
      removeItem: (productId) => set((state) => ({ items: state.items.filter((item) => item.productId !== productId) })),
      clear: () => set({ items: [] }),
    }),
    {
      name: "pixelmart-compare",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items }),
      skipHydration: true,
      onRehydrateStorage: () => () => {
        useCompareStore.setState({ hydrated: true });
      },
    },
  ),
);
