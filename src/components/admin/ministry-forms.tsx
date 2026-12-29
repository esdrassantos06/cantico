"use client";

import { useRef, useState, useTransition, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  assignMinistryAction,
  createMinistryAction,
  deleteMinistryAction,
  removeMinistryAssignmentAction,
} from "@/app/admin/membros/actions";
import { MinistryIconPicker } from "@/components/admin/ministry-icon-picker";
import { fieldClassName } from "@/components/ui/form-field";
import { FormSelect } from "@/components/ui/form-select";
import { SelectMenu } from "@/components/ui/select-menu";
import {
  MINISTRY_TYPE_LABELS,
  SUBORGANIZATION_MINISTRY_TYPES,
} from "@/lib/organizations/ministry";

export function MinistryCreateForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await createMinistryAction(data);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Suborganização criada.");
      formRef.current?.reset();
      router.refresh();
    });
  }

  return (
    <form
      noValidate
      ref={formRef}
      onSubmit={handleSubmit}
      className="space-y-4"
    >
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_190px]">
        <label className="flex flex-col gap-1.5 text-xs font-medium">
          <span>Nome da suborganização</span>
          <input
            name="name"
            required
            maxLength={80}
            placeholder="Ex.: Louvor, Diaconia, Kids"
            disabled={pending}
            className={fieldClassName}
          />
        </label>
        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-foreground">
            Tipo de ministério
          </span>
          <FormSelect
            name="ministryType"
            ariaLabel="Tipo de ministério"
            defaultValue="other"
            disabled={pending}
            options={SUBORGANIZATION_MINISTRY_TYPES.map((type) => ({
              value: type,
              label: MINISTRY_TYPE_LABELS[type],
            }))}
          />
        </div>
      </div>
      <fieldset className="space-y-2">
        <legend className="text-xs font-medium">Ícone</legend>
        <MinistryIconPicker disabled={pending} />
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          O tipo Louvor ativa Ensaios e Sugestões de louvores. O ícone é apenas
          visual e aparece na lista de suborganizações da página inicial.
        </p>
      </fieldset>
      <button
        type="submit"
        disabled={pending}
        className="btn btn-primary shrink-0"
      >
        <Plus className="size-4" aria-hidden="true" />
        {pending ? "A adicionar..." : "Adicionar"}
      </button>
    </form>
  );
}

interface MinistryDeleteFormProps {
  ministryId: string;
  name: string;
}

export function MinistryDeleteForm({
  ministryId,
  name,
}: MinistryDeleteFormProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await deleteMinistryAction(data);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Suborganização removida.");
      router.refresh();
    });
  }

  return (
    <form noValidate onSubmit={handleSubmit}>
      <input type="hidden" name="ministryId" value={ministryId} />
      <button
        type="submit"
        disabled={pending}
        aria-label={`Remover suborganização ${name}`}
        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-secondary px-3.5 text-xs font-medium text-secondary-foreground transition-colors hover:border-destructive/30 hover:bg-destructive/10 hover:text-destructive disabled:cursor-not-allowed disabled:opacity-50"
      >
        Remover suborganização
        <Trash2 className="size-3.5" aria-hidden="true" />
      </button>
    </form>
  );
}

interface MinistryUnassignFormProps {
  userId: string;
  memberName: string;
  ministryId: string;
  ministryName: string;
}

export function MinistryUnassignForm({
  userId,
  memberName,
  ministryId,
  ministryName,
}: MinistryUnassignFormProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await removeMinistryAssignmentAction(data);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Suborganização removida do membro.");
      router.refresh();
    });
  }

  return (
    <form noValidate onSubmit={handleSubmit}>
      <input type="hidden" name="userId" value={userId} />
      <input type="hidden" name="ministryId" value={ministryId} />
      <button
        type="submit"
        disabled={pending}
        aria-label={`Remover ${ministryName} de ${memberName}`}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-accent px-3.5 text-xs font-medium text-accent-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:cursor-not-allowed disabled:opacity-50"
      >
        {ministryName}
        <Trash2 className="size-3.5" aria-hidden="true" />
      </button>
    </form>
  );
}

interface MinistryAssignFormProps {
  userId: string;
  memberName: string;
  availableMinistries: { id: string; name: string }[];
}

export function MinistryAssignForm({
  userId,
  memberName,
  availableMinistries,
}: MinistryAssignFormProps) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();
  const [ministryId, setMinistryId] = useState(
    availableMinistries[0]?.id ?? "",
  );

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !ministryId) return;
    const data = new FormData(event.currentTarget);
    data.set("ministryId", ministryId);
    startTransition(async () => {
      const result = await assignMinistryAction(data);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Suborganização atribuída.");
      formRef.current?.reset();
      router.refresh();
    });
  }

  const single = availableMinistries.length === 1;
  const targetName = single ? availableMinistries[0]?.name : "a suborganização";

  return (
    <form
      noValidate
      ref={formRef}
      onSubmit={handleSubmit}
      className="flex w-full items-center gap-2 sm:w-auto"
    >
      <input type="hidden" name="userId" value={userId} />
      <input type="hidden" name="ministryId" value={ministryId} />
      {single ? null : (
        <SelectMenu
          value={ministryId}
          onValueChange={setMinistryId}
          ariaLabel={`${availableMinistries.find((item) => item.id === ministryId)?.name ?? "Suborganização"} · suborganização para ${memberName}`}
          placeholder="Escolher suborganização"
          disabled={pending}
          options={availableMinistries.map((item) => ({
            value: item.id,
            label: item.name,
          }))}
          className="w-full sm:w-48"
        />
      )}
      <button
        type="submit"
        disabled={pending || !ministryId}
        aria-label={`Adicionar ${memberName} a ${targetName}`}
        className="btn btn-outline btn-sm shrink-0"
      >
        {pending
          ? "Adicionando..."
          : single
            ? `Adicionar a ${targetName}`
            : "Adicionar"}
      </button>
    </form>
  );
}
