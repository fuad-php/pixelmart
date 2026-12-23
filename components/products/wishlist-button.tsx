"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { getErrorMessage, cn } from "@/lib/utils";
import { Button, type ButtonProps } from "@/components/ui/button";

export interface WishlistButtonProps {
  productId: string;
  saved: boolean;
  onChange: (saved: boolean) => void;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
  withLabel?: boolean;
}

/** Toggles a product in the buyer's wishlist (idempotent server endpoints). */
export function WishlistButton({
  productId,
  saved,
  onChange,
  variant = "secondary",
  size = "md",
  className,
  withLabel = true,
}: WishlistButtonProps) {
  const [loading, setLoading] = useState(false);

  const toggle = async () => {
    setLoading(true);
    try {
      if (saved) {
        await api.delete(`/api/wishlist/${productId}`);
        onChange(false);
        toast.success("Removed from your wishlist");
      } else {
        await api.post(`/api/wishlist/${productId}`);
        onChange(true);
        toast.success("Saved to your wishlist", { description: "Find it any time under Wishlist in your dashboard." });
      }
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      variant={variant}
      size={size}
      className={cn(!withLabel && "px-0", className)}
      loading={loading}
      onClick={toggle}
      aria-pressed={saved}
      aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
      title={saved ? "Remove from wishlist" : "Save to wishlist"}
    >
      {!loading ? (
        <Heart className={cn("h-4 w-4", saved && "fill-danger text-danger")} aria-hidden="true" />
      ) : null}
      {withLabel ? (saved ? "Saved" : "Save") : null}
    </Button>
  );
}

export default WishlistButton;
