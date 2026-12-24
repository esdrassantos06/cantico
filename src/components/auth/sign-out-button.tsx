"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { signOutWithCleanup } from "@/lib/auth/sign-out-client";

export function SignOutButton() {
  const router = useRouter();

  async function handleSignOut() {
    await signOutWithCleanup();
    router.replace("/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3.5 text-xs font-medium min-h-11 hover:opacity-80 transition-opacity"
    >
      <LogOut className="size-3.5" aria-hidden="true" />
      Sair
    </button>
  );
}
