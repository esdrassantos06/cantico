"use client";

import { useTransition, type  SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteMemberAction } from "@/app/admin/membros/actions";

interface MemberDeleteFormProps {
  userId: string;
  memberName: string;
}

export function MemberDeleteForm({
  userId,
  memberName,
}: MemberDeleteFormProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleSubmit(event:  SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (
      !window.confirm(
        `Apagar definitivamente ${memberName}? Esta ação não pode ser anulada.`,
      )
    ) {
      return;
    }

    const form = event.currentTarget;
    const data = new FormData(form);
    startTransition(async () => {
      const result = await deleteMemberAction(data);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(`${memberName} foi apagado.`);
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-2">
      <input type="hidden" name="userId" value={userId} />
      <button
        type="submit"
        disabled={pending}
        aria-label={`Apagar ${memberName}`}
        className="btn btn-danger btn-sm"
      >
        <Trash2 className="size-3.5" aria-hidden="true" />
        {pending ? "Apagando..." : "Apagar membro"}
      </button>
    </form>
  );
}
