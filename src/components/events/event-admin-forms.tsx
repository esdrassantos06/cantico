"use client";

import { useState, useTransition, type SubmitEvent } from "react";
import { flushSync } from "react-dom";
import { useRouter } from "next/navigation";
import { Ban, Copy, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  cancelEventAction,
  deleteEventAction,
  duplicateEventAction,
  setEventStatusAction,
  substituteEventMinisterAction,
} from "@/app/eventos/actions";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { runViewTransition } from "@/lib/motion/view-transition";

export function EventDuplicateForm({ eventId }: { eventId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await duplicateEventAction(data);
      if (result.error || !result.eventId) {
        toast.error(result.error ?? "Não foi possível duplicar o evento.");
        return;
      }
      toast.success(result.success ?? "Escolha a nova data para duplicar.");
      router.push(`/eventos/novo?duplicar=${result.eventId}`);
    });
  }

  return (
    <form onSubmit={handleSubmit}>
      <input type="hidden" name="eventId" value={eventId} />
      <button
        type="submit"
        disabled={pending}
        className="btn btn-secondary btn-sm"
      >
        <Copy className="size-3.5" aria-hidden="true" />
        Duplicar sem data
      </button>
    </form>
  );
}

interface EventStatusFormProps {
  eventId: string;
  status: "draft" | "finalized";
}

export function EventStatusForm({ eventId, status }: EventStatusFormProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [currentStatus, setCurrentStatus] = useState(status);
  const [lastStatus, setLastStatus] = useState(status);
  const nextStatus = currentStatus === "finalized" ? "draft" : "finalized";

  if (status !== lastStatus) {
    setLastStatus(status);
    setCurrentStatus(status);
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    startTransition(async () => {
      const result = await setEventStatusAction({
        eventId,
        status: nextStatus,
      });
      if (result.error) {
        toast.error(result.error);
        return;
      }
      await runViewTransition(() => {
        flushSync(() => setCurrentStatus(nextStatus));
        router.refresh();
      });
      toast.success(
        result.success ??
          (nextStatus === "finalized"
            ? "Escala finalizada."
            : "Evento guardado como rascunho."),
      );
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      style={{ viewTransitionName: "event-status-control" }}
    >
      <button
        type="submit"
        disabled={pending}
        className="btn btn-primary btn-sm"
      >
        {currentStatus === "finalized"
          ? "Guardar como rascunho"
          : "Finalizar escala"}
      </button>
    </form>
  );
}

export function EventCancelForm({
  eventId,
  eventName,
}: {
  eventId: string;
  eventName: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleConfirm() {
    if (pending) return;
    startTransition(async () => {
      const result = await cancelEventAction({ eventId });
      if (result.error) {
        toast.error(result.error);
        return;
      }
      setOpen(false);
      toast.success(result.success ?? "Evento cancelado.");
      router.refresh();
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={pending}
        className="btn btn-danger btn-sm"
      >
        <Ban className="size-3.5" aria-hidden="true" />
        {pending ? "Cancelando..." : "Cancelar evento"}
      </button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`Cancelar ${eventName}?`}
        description="O evento deixa de aparecer na partilha pública e na agenda dos membros. Os membros escalados recebem uma notificação de cancelamento e os lembretes pendentes são cancelados. Esta ação não pode ser anulada."
        confirmLabel="Cancelar evento"
        pendingLabel="Cancelando..."
        cancelLabel="Manter evento"
        onConfirm={handleConfirm}
        pending={pending}
        icon={<Ban className="size-4.5" aria-hidden="true" />}
      />
    </>
  );
}

export function EventDeleteForm({ eventId }: { eventId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await deleteEventAction(data);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(result.success ?? "Evento excluído.");
      router.push("/eventos");
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit}>
      <input type="hidden" name="eventId" value={eventId} />
      <button
        type="submit"
        disabled={pending}
        className="btn btn-danger btn-sm"
      >
        <Trash2 className="size-3.5" aria-hidden="true" />
        Excluir evento
      </button>
    </form>
  );
}

interface EventSubstituteFormProps {
  eventId: string;
  ministers: {
    userId: string;
    name: string;
    assignment: string;
    unavailable?: boolean;
  }[];
  users: { id: string; name: string }[];
}

export function EventSubstituteForm({
  eventId,
  ministers,
  users,
}: EventSubstituteFormProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await substituteEventMinisterAction(data);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(result.success ?? "Membro substituído.");
      router.refresh();
    });
  }

  const orderedMinisters = [...ministers].sort(
    (left, right) =>
      Number(Boolean(right.unavailable)) - Number(Boolean(left.unavailable)),
  );
  const preferredFrom =
    orderedMinisters.find((minister) => minister.unavailable)?.userId ??
    orderedMinisters[0]?.userId ??
    "";

  return (
    <form
      id="substituir-membro"
      onSubmit={handleSubmit}
      className="scroll-mt-24 space-y-3 border-t border-border pt-4"
    >
      <input type="hidden" name="eventId" value={eventId} />
      <div className="space-y-1">
        <h3 className="text-sm font-semibold">Substituir membro da equipa</h3>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Troca o membro escalado mantendo o instrumento/funções e a condição
          de ministro. Use quando alguém não pode comparecer. Membros
          indisponíveis aparecem primeiro e ficam marcados como substituídos,
          sem poderem voltar a marcar disponibilidade.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
        <div className="space-y-1.5">
          <label
            htmlFor="substitute-from"
            className="text-xs font-medium text-muted-foreground"
          >
            Membro a substituir
          </label>
          <select
            id="substitute-from"
            name="fromUserId"
            required
            disabled={pending}
            defaultValue={preferredFrom}
            className="h-11 w-full rounded-lg border border-input bg-background px-3 text-xs"
          >
            {orderedMinisters.map((minister) => (
              <option key={minister.userId} value={minister.userId}>
                {minister.name} · {minister.assignment}
                {minister.unavailable ? " · indisponível" : ""}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label
            htmlFor="substitute-to"
            className="text-xs font-medium text-muted-foreground"
          >
            Novo membro
          </label>
          <select
            id="substitute-to"
            name="toUserId"
            required
            disabled={pending}
            className="h-11 w-full rounded-lg border border-input bg-background px-3 text-xs"
          >
            {users.map((userOption) => (
              <option key={userOption.id} value={userOption.id}>
                {userOption.name}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" disabled={pending} className="btn btn-secondary btn-sm">
          Substituir
        </button>
      </div>
    </form>
  );
}
