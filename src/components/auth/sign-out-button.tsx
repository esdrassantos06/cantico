"use client";

import { LogOut } from "lucide-react";
import { useState } from "react";
import { signOutAndRedirect } from "@/lib/auth/sign-out-client";

export function SignOutButton() {
  const [pending, setPending] = useState(false);

  async function handleSignOut() {
    setPending(true);
    try {
      await signOutAndRedirect();
    } catch {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleSignOut()}
      disabled={pending}
      className="btn btn-secondary btn-sm"
    >
      <LogOut className="size-3.5" aria-hidden="true" />
      {pending ? "A sair..." : "Sair"}
    </button>
  );
}
