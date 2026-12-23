"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import type { DownloadResult } from "@/lib/types";
import { getErrorMessage } from "@/lib/utils";
import { Button, type ButtonProps } from "@/components/ui/button";

export interface DownloadButtonProps {
  productId: string;
  label?: string;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
}

/**
 * Asks the API for a short-lived signed URL, then triggers the browser download.
 * Only buyers with a paid order receive a URL — the server enforces ownership.
 */
export function DownloadButton({ productId, label = "Download", variant = "lime", size = "sm", className }: DownloadButtonProps) {
  const [loading, setLoading] = useState(false);

  const handleDownload = async () => {
    setLoading(true);
    try {
      const { data } = await api.get<DownloadResult>(`/api/downloads/${productId}`);
      const anchor = document.createElement("a");
      anchor.href = data.url;
      anchor.download = data.fileName || "pixelmart-asset";
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      toast.success("Your download is ready", {
        description: `${data.productName} · the secure link expires in 5 minutes.`,
      });
    } catch (error) {
      toast.error("Download unavailable", { description: getErrorMessage(error) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button variant={variant} size={size} className={className} loading={loading} onClick={handleDownload}>
      {!loading ? <Download className="h-4 w-4" aria-hidden="true" /> : null}
      {label}
    </Button>
  );
}

export default DownloadButton;
