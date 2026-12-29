"use client";

import { useTransition, type SubmitEvent } from "react";
import { KeyRound } from "lucide-react";
import { toast } from "sonner";
import { sendPasswordResetAction } from "@/app/admin/membros/actions";

interface MemberResetPasswordFormProps {
  userId: string;
  memberName: string;
}

export function MemberResetPasswordForm({
  userId,
  memberName,
}: MemberResetPasswordFormProps) {
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const data = new FormData();
    data.set("userId", userId);
    startTransition(async () => {
      const result = await sendPasswordResetAction(data);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Email de recuperação enviado.");
    });
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="flex items-center gap-2"
    >
      <button
        type="submit"
        disabled={pending}
        aria-label={`Recuperar palavra-passe de ${memberName}`}
        className="btn btn-outline btn-sm"
      >
        <KeyRound className="size-3.5" aria-hidden="true" />
        {pending ? "A enviar..." : "Recuperar palavra-passe"}
      </button>
    </form>
  );
}
