"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { deleteMemberAction } from "@/app/admin/membros/actions";
import { FormMessage } from "@/components/ui/form-field";

interface MemberDeleteFormProps {
  userId: string;
  memberName: string;
}

export function MemberDeleteForm({
  userId,
  memberName,
}: MemberDeleteFormProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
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
    setError(null);
    startTransition(async () => {
      const result = await deleteMemberAction(data);
      if (result.error) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="space-y-1.5">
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
      <FormMessage message={error ?? undefined} />
    </div>
  );
}
