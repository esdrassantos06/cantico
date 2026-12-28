"use client";

import Link from "next/link";
import { authClient } from "@/lib/auth/client";

export function AdminLink() {
  const { data } = authClient.useSession();
  const role = (data?.user as { role?: string } | undefined)?.role;
  if (role !== "admin") return null;

  return (
    <Link href="/admin/convites" prefetch className="btn btn-secondary btn-sm">
      Convites
    </Link>
  );
}
