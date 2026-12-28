"use client";

import { useRef, useTransition, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  assignMinistryAction,
  createMinistryAction,
  deleteMinistryAction,
  removeMinistryAssignmentAction,
} from "@/app/admin/membros/actions";
import { fieldClassName } from "@/components/ui/form-field";
import { cn } from "@/lib/utils";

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
      ref={formRef}
      onSubmit={handleSubmit}
      className="flex flex-col gap-2 sm:flex-row"
    >
      <input
        name="name"
        required
        maxLength={80}
        placeholder="Nome da suborganização"
        aria-label="Nome da nova suborganização"
        disabled={pending}
        className={cn(fieldClassName, "sm:flex-1")}
      />
      <button
        type="submit"
        disabled={pending}
        className="btn btn-primary shrink-0"
      >
        <Plus className="size-4" aria-hidden="true" />
        {pending ? "Adicionando..." : "Adicionar"}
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
    <form onSubmit={handleSubmit}>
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
    <form onSubmit={handleSubmit}>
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

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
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

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      className="flex w-full items-center gap-2 sm:w-auto"
    >
      <input type="hidden" name="userId" value={userId} />
      <select
        name="ministryId"
        required
        disabled={pending}
        aria-label={`Suborganização para ${memberName}`}
        className="h-11 min-w-0 flex-1 rounded-lg border border-input bg-background pl-3 text-xs sm:flex-none"
      >
        <option value="">Adicionar suborganização</option>
        {availableMinistries.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </select>
      <button
        type="submit"
        disabled={pending}
        className="btn btn-outline btn-sm shrink-0"
      >
        Adicionar
      </button>
    </form>
  );
}
