"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Ban } from "lucide-react";
import { toast } from "sonner";
import { revokeInvitationAction } from "@/app/admin/convites/actions";

interface InviteRevokeFormProps {
  invitationId: string;
  email: string;
}

export function InviteRevokeForm({
  invitationId,
  email,
}: InviteRevokeFormProps) {
  const router = useRouter();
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
    startTransition(async () => {
      const result = await revokeInvitationAction(data);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Convite revogado.");
      router.refresh();
    });
  }

  return (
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
  );
}
