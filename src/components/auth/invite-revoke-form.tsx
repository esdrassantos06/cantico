"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Ban } from "lucide-react";
import { revokeInvitationAction } from "@/app/admin/convites/actions";
import { FormMessage } from "@/components/ui/form-field";

interface InviteRevokeFormProps {
  invitationId: string;
  email: string;
}

export function InviteRevokeForm({
  invitationId,
  email,
}: InviteRevokeFormProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleRevoke() {
    if (pending) return;
    if (
      !window.confirm(
        `Revogar o convite para ${email}? O link deixará de funcionar.`,
      )
    ) {
      return;
    }

    const data = new FormData();
    data.set("invitationId", invitationId);
    setError(null);
    startTransition(async () => {
      const result = await revokeInvitationAction(data);
      if (result.error) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="space-y-1.5">
      <button
        type="button"
        onClick={handleRevoke}
        disabled={pending}
        aria-label={`Revogar convite para ${email}`}
        className="btn btn-danger btn-sm"
      >
        <Ban className="size-3.5" aria-hidden="true" />
        {pending ? "A revogar..." : "Revogar"}
      </button>
      <FormMessage message={error ?? undefined} />
    </div>
  );
}
