"use client";

import { LogOut } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { signOutAndRedirect } from "@/lib/auth/sign-out-client";

export function SignOutButton() {
  const [pending, setPending] = useState(false);

  async function handleSignOut() {
    setPending(true);
    try {
      await signOutAndRedirect();
    } catch {
      toast.error("Não foi possível sair. Tente novamente.");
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
