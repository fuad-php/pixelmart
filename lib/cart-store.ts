"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  thumbnail: string;
  price: number;
  regularPrice: number;
  sellerName: string;
  categorySlug: string;
}

interface CartState {
  items: CartItem[];
  hydrated: boolean;
  addItem: (item: CartItem) => void;
  removeItem: (productId: string) => void;
  removeMany: (productIds: string[]) => void;
  clear: () => void;
}

/**
 * Shopping cart (digital products — quantity is always 1).
 * Persisted to localStorage. Hydration is skipped during SSR and triggered from
 * <Providers> on mount so server and first client render always match.
 */
export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      hydrated: false,
      addItem: (item) =>
        set((state) =>
          state.items.some((existing) => existing.productId === item.productId)
            ? state
            : { items: [...state.items, item] },
        ),
      removeItem: (productId) => set((state) => ({ items: state.items.filter((item) => item.productId !== productId) })),
      removeMany: (productIds) =>
        set((state) => ({ items: state.items.filter((item) => !productIds.includes(item.productId)) })),
      clear: () => set({ items: [] }),
    }),
    {
      name: "pixelmart-cart",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items }),
      skipHydration: true,
      onRehydrateStorage: () => () => {
        useCartStore.setState({ hydrated: true });
      },
    },
  ),
);

export const cartSubtotal = (items: CartItem[]) => items.reduce((sum, item) => sum + item.price, 0);
