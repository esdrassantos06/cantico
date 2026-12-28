"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import {
  completeOnboardingAction,
  resetOnboardingAction,
} from "@/app/admin/configuracoes/actions";

export function OnboardingActions({ completed }: { completed: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function run(
    action: () => Promise<{ ok?: true; error?: string }>,
    message: string,
  ) {
    if (pending) return;
    startTransition(async () => {
      const result = await action();
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(message);
      router.refresh();
    });
  }

  if (completed) {
    return (
      <button
        type="button"
        disabled={pending}
        onClick={() => run(resetOnboardingAction, "Configuração reaberta.")}
        className="btn btn-secondary btn-sm"
      >
        <RotateCcw className="size-3.5" aria-hidden="true" />
        Rever configuração inicial
      </button>
    );
  }

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        run(completeOnboardingAction, "Configuração inicial concluída.")
      }
      className="btn btn-primary btn-sm"
    >
      <CheckCircle2 className="size-3.5" aria-hidden="true" />
      {pending ? "A guardar..." : "Marcar como concluída"}
    </button>
  );
}
