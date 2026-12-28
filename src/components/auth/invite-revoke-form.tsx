"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Ban } from "lucide-react";
import { toast } from "sonner";
import { revokeInvitationAction } from "@/app/admin/convites/actions";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

interface InviteRevokeFormProps {
  invitationId: string;
  email: string;
}

export function InviteRevokeForm({
  invitationId,
  email,
}: InviteRevokeFormProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleConfirm() {
    if (pending) return;
    startTransition(async () => {
      const data = new FormData();
      data.set("invitationId", invitationId);
      const result = await revokeInvitationAction(data);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      setOpen(false);
      toast.success("Convite revogado.");
      router.refresh();
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={pending}
        aria-label={`Revogar convite para ${email}`}
        className="btn btn-danger btn-sm"
      >
        <Ban className="size-3.5" aria-hidden="true" />
        {pending ? "A revogar..." : "Revogar"}
      </button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Revogar convite?"
        description={`O link enviado para ${email} deixa de funcionar imediatamente.`}
        confirmLabel="Revogar convite"
        pendingLabel="A revogar..."
        onConfirm={handleConfirm}
        pending={pending}
        icon={<Ban className="size-4.5" aria-hidden="true" />}
      />
    </>
  );
}
