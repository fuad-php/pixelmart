"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/auth-client";
import { roleDashboard } from "@/lib/format";
import { PixelLoader } from "@/components/ui/skeleton";

/** `/profile` forwards to the role-specific profile page. */
export default function ProfileRedirectPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const role = (session?.user as { role?: string | null } | undefined)?.role;

  useEffect(() => {
    if (isPending) return;
    if (!session?.user) {
      router.replace("/login?redirect=/profile");
      return;
    }
    router.replace(`${roleDashboard(role)}/profile`);
  }, [isPending, session, role, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper">
      <PixelLoader label="Opening your profile" />
    </div>
  );
}
