"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Eraser } from "lucide-react";
import { toast } from "sonner";
import { clearRecentInvitationsAction } from "@/app/admin/convites/actions";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

export function ClearInvitationsButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleConfirm() {
    if (pending) return;
    startTransition(async () => {
      const result = await clearRecentInvitationsAction();
      if (result.error) {
        toast.error(result.error);
        return;
      }
      setOpen(false);
      toast.success("Lista de convites recentes limpa.");
      router.refresh();
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={pending}
        className="btn btn-outline btn-sm"
      >
        <Eraser className="size-3.5" aria-hidden="true" />
        Limpar convites
      </button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Limpar convites recentes?"
        description="Remove o histórico de convites da organização, incluindo pendentes e aceites. Os links pendentes deixam de funcionar."
        confirmLabel="Limpar lista"
        pendingLabel="A limpar..."
        onConfirm={handleConfirm}
        pending={pending}
        icon={<Eraser className="size-4.5" aria-hidden="true" />}
      />
    </>
  );
}
