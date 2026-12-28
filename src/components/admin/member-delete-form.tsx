"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteMemberAction } from "@/app/admin/membros/actions";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

interface MemberDeleteFormProps {
  userId: string;
  memberName: string;
}

export function MemberDeleteForm({
  userId,
  memberName,
}: MemberDeleteFormProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleConfirm() {
    if (pending) return;
    startTransition(async () => {
      const data = new FormData();
      data.set("userId", userId);
      const result = await deleteMemberAction(data);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      setOpen(false);
      toast.success(`${memberName} foi apagado.`);
      router.refresh();
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={pending}
        aria-label={`Apagar membro ${memberName}`}
        className="btn btn-danger btn-sm"
      >
        <Trash2 className="size-3.5" aria-hidden="true" />
        {pending ? "Apagando..." : "Apagar membro"}
      </button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`Apagar ${memberName}?`}
        description="Esta ação remove o membro definitivamente e não pode ser anulada. O histórico de eventos e a auditoria mantêm apenas referências sem dados pessoais."
        confirmLabel="Apagar membro"
        pendingLabel="Apagando..."
        onConfirm={handleConfirm}
        pending={pending}
        icon={<Trash2 className="size-4.5" aria-hidden="true" />}
      />
    </>
  );
}
