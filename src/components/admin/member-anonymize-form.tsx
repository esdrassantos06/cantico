"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { UserX } from "lucide-react";
import { toast } from "sonner";
import { anonymizeMemberAction } from "@/app/admin/membros/actions";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

interface MemberAnonymizeFormProps {
  userId: string;
  memberName: string;
}

export function MemberAnonymizeForm({
  userId,
  memberName,
}: MemberAnonymizeFormProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleConfirm() {
    if (pending) return;
    startTransition(async () => {
      const data = new FormData();
      data.set("userId", userId);
      data.set("confirmation", "ANONIMIZAR");
      const result = await anonymizeMemberAction(data);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      setOpen(false);
      toast.success("Dados pessoais anonimizados.");
      router.refresh();
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={pending}
        aria-label={`Anonimizar dados de ${memberName}`}
        className="btn btn-outline btn-sm"
      >
        <UserX className="size-3.5" aria-hidden="true" />
        {pending ? "Anonimizando..." : "Anonimizar dados"}
      </button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`Anonimizar ${memberName}?`}
        description="O nome e o email são substituídos, as sessões, contas, subscrições push e preferências são removidas, e o histórico mantém apenas o identificador. Esta ação não pode ser anulada."
        confirmLabel="Anonimizar dados"
        pendingLabel="Anonimizando..."
        onConfirm={handleConfirm}
        pending={pending}
        icon={<UserX className="size-4.5" aria-hidden="true" />}
      />
    </>
  );
}
