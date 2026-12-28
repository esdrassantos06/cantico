"use client";

import { useTransition, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { Clock, Save } from "lucide-react";
import { toast } from "sonner";
import { updateInstallationSettingsAction } from "@/app/admin/configuracoes/actions";
import { fieldClassName } from "@/components/ui/form-field";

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
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="max-w-xs space-y-1.5">
        <label
          htmlFor="defaultEventTime"
          className="flex items-center gap-2 text-xs font-medium"
        >
          <Clock className="size-3.5 text-muted-foreground" aria-hidden="true" />
          Horário padrão de novos eventos
        </label>
        <input
          id="defaultEventTime"
          name="defaultEventTime"
          type="time"
          required
          defaultValue={defaultEventTime}
          disabled={pending}
          className={fieldClassName}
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
