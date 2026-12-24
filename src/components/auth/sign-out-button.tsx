"use client";

import { useRouter } from "next/navigation";
import {LogOut} from "lucide-react";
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
      className="btn btn-secondary btn-sm"
    >
      <LogOut className="size-3.5" aria-hidden="true" />
      Sair
    </button>
  );
}
