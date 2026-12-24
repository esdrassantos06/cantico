"use client";

import Link from "next/link";
import { authClient } from "@/lib/auth/client";

export function AdminLink() {
  const { data } = authClient.useSession();
  const role = (data?.user as { role?: string } | undefined)?.role;
  if (role !== "admin") return null;

  return (
    <Link
      href="/admin/convites"
      className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3.5 text-xs font-medium min-h-11 hover:opacity-80 transition-opacity"
    >
      Convites
    </Link>
  );
}
