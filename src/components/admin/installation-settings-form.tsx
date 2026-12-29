"use client";

import { useTransition, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { Clock, Save } from "lucide-react";
import { toast } from "sonner";
import { updateInstallationSettingsAction } from "@/app/admin/configuracoes/actions";
import { TimeField } from "@/components/ui/form-controls";

export function InstallationSettingsForm({
  defaultEventTime,
}: {
  defaultEventTime: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    startTransition(async () => {
      const result = await updateInstallationSettingsAction(new FormData(form));
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Configurações guardadas.");
      router.refresh();
    });
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      <div className="w-full max-w-xs min-w-0 space-y-1.5">
        <label
          htmlFor="defaultEventTime"
          className="flex min-w-0 items-center gap-2 text-xs font-medium"
        >
          <Clock
            className="size-3.5 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <span className="min-w-0">Horário padrão de novos eventos</span>
        </label>
        <TimeField
          id="defaultEventTime"
          name="defaultEventTime"
          required
          defaultValue={defaultEventTime}
          disabled={pending}
        />
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Usado como sugestão ao criar eventos sem duplicar outro. Pode ser
          alterado em cada evento.
        </p>
      </div>
      <button type="submit" disabled={pending} className="btn btn-primary">
        <Save className="size-4" aria-hidden="true" />
        {pending ? "A guardar..." : "Guardar definições"}
      </button>
    </form>
  );
}
