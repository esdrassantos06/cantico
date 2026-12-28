"use client";

import { useTransition, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { Building2, Plus } from "lucide-react";
import { toast } from "sonner";
import { createOrganizationAction } from "@/app/organizacoes/actions";
import { FormField, fieldClassName } from "@/components/ui/form-field";
import { cn } from "@/lib/utils";

export function OrganizationCreateForm() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    startTransition(async () => {
      const result = await createOrganizationAction(new FormData(form));
      if (result.error) {
        toast.error(result.error);
        return;
      }
      form.reset();
      toast.success("Organização criada.");
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px_auto] sm:items-end"
    >
      <FormField
        id="organization-name"
        name="name"
        label="Nome da organização"
        required
        maxLength={80}
        placeholder="Igreja, banda ou projeto"
        disabled={pending}
      />
      <label className="space-y-1.5 text-sm font-medium">
        <span>Tipo</span>
        <select
          name="kind"
          aria-label="Tipo de organização"
          disabled={pending}
          className={cn(fieldClassName)}
          defaultValue="church"
        >
          <option value="church">Igreja</option>
          <option value="band">Banda</option>
          <option value="other">Outro</option>
        </select>
      </label>
      <button
        type="submit"
        disabled={pending}
        className="btn btn-primary shrink-0"
      >
        {pending ? (
          "Criando..."
        ) : (
          <>
            <Plus className="size-4" aria-hidden="true" />
            Criar organização
          </>
        )}
      </button>
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground sm:col-span-3">
        <Building2 className="size-3.5" aria-hidden="true" />
        O admin master vê e gere todas as organizações principais.
      </p>
    </form>
  );
}
