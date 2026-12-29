"use client";

import { useTransition, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { Building2, Plus } from "lucide-react";
import { toast } from "sonner";
import { createOrganizationAction } from "@/app/organizacoes/actions";
import { FormField } from "@/components/ui/form-field";
import { FormSelect } from "@/components/ui/form-select";

interface OrganizationCreateFormProps {
  onCreated?: () => void;
  onPendingChange?: (pending: boolean) => void;
  showHint?: boolean;
}

export function OrganizationCreateForm({
  onCreated,
  onPendingChange,
  showHint = true,
}: OrganizationCreateFormProps = {}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    onPendingChange?.(true);
    startTransition(async () => {
      try {
        const result = await createOrganizationAction(new FormData(form));
        if (result.error) {
          toast.error(result.error);
          return;
        }
        form.reset();
        toast.success("Organização criada.");
        if (onCreated) {
          onCreated();
        } else {
          router.refresh();
        }
      } finally {
        onPendingChange?.(false);
      }
    });
  }

  return (
    <form
      noValidate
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
        <FormSelect
          name="kind"
          ariaLabel="Tipo de organização"
          disabled={pending}
          defaultValue="church"
          options={[
            { value: "church", label: "Igreja" },
            { value: "band", label: "Banda" },
            { value: "other", label: "Outro projeto" },
          ]}
        />
      </label>
      <button
        type="submit"
        disabled={pending}
        className="btn btn-primary shrink-0"
      >
        {pending ? (
          "A criar..."
        ) : (
          <>
            <Plus className="size-4" aria-hidden="true" />
            Criar organização
          </>
        )}
      </button>
      {showHint ? (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground sm:col-span-3">
          <Building2 className="size-3.5" aria-hidden="true" />A organização
          fica logo disponível na lista e no seletor de organizações.
        </p>
      ) : null}
    </form>
  );
}
