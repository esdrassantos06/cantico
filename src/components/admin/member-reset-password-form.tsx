"use client";

import { useState, useTransition, type FormEvent } from "react";
import { KeyRound } from "lucide-react";
import { sendPasswordResetAction } from "@/app/admin/membros/actions";
import { FormMessage } from "@/components/ui/form-field";

interface MemberResetPasswordFormProps {
  userId: string;
  memberName: string;
}

export function MemberResetPasswordForm({
  userId,
  memberName,
}: MemberResetPasswordFormProps) {
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const data = new FormData();
    data.set("userId", userId);
    setError(null);
    setSent(false);
    startTransition(async () => {
      const result = await sendPasswordResetAction(data);
      if (result.error) {
        setError(result.error);
        return;
      }
      setSent(true);
    });
  }

  return (
    <div className="space-y-1.5">
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <button
          type="submit"
          disabled={pending}
          aria-label={`Enviar recuperação de senha para ${memberName}`}
          className="btn btn-outline btn-sm"
        >
          <KeyRound className="size-3.5" aria-hidden="true" />
          {pending ? "Enviando..." : "Recuperar senha"}
        </button>
      </form>
      {error ? <FormMessage message={error} /> : null}
      {sent ? (
        <FormMessage
          tone="success"
          message="Email de recuperação enviado."
        />
      ) : null}
    </div>
  );
}
