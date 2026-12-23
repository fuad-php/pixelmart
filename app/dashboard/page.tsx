"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/auth-client";
import { roleDashboard } from "@/lib/format";
import { PixelLoader } from "@/components/ui/skeleton";

/** `/dashboard` has no workspace of its own — forward to the visitor's role dashboard. */
export default function DashboardIndexPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const role = (session?.user as { role?: string | null } | undefined)?.role;

  useEffect(() => {
    if (isPending) return;
    if (!session?.user) {
      router.replace("/login?redirect=/dashboard");
      return;
    }
    router.replace(roleDashboard(role));
  }, [isPending, session, role, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper">
      <PixelLoader label="Opening your dashboard" />
    </div>
  );
}
