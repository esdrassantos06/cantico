"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarX2, Pencil, Users } from "lucide-react";
import { toast } from "sonner";
import { cancelRehearsalAction } from "@/app/ensaios/actions";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  RehearsalForm,
  type RehearsalFormDefaults,
} from "@/components/rehearsals/rehearsal-form";
import { cn } from "@/lib/utils";
import {
  formatRehearsalDate,
  formatRehearsalWhen,
} from "@/lib/rehearsals/policy";
import type { RehearsalView } from "@/lib/rehearsals/queries";

export function RehearsalItem({
  rehearsal,
  users,
  fixedOptions,
  canEdit,
}: {
  rehearsal: RehearsalView;
  users: { id: string; name: string }[];
  fixedOptions: {
    id: string;
    name: string;
    weekday: number | null;
    startTime: string;
  }[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const replacing = rehearsal.kind === "fixed" && rehearsal.replacement;

  function handleCancel() {
    if (pending) return;
    startTransition(async () => {
      const result = await cancelRehearsalAction({
        rehearsalId: rehearsal.id,
      });
      if (result.error) {
        toast.error(result.error);
        return;
      }
      setConfirmOpen(false);
      toast.success(result.success ?? "Ensaio cancelado.");
      router.refresh();
    });
  }

  const defaults: RehearsalFormDefaults = {
    id: rehearsal.id,
    name: rehearsal.name,
    weekday: rehearsal.weekday,
    date: rehearsal.date,
    startTime: rehearsal.startTime,
    description: rehearsal.description,
    replacesRehearsalId: rehearsal.replacesRehearsalId,
    participantIds: rehearsal.participants.map((item) => item.id),
  };

  if (editing) {
    return (
      <article className="surface space-y-4 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">
            Editar {rehearsal.kind === "fixed" ? "ensaio fixo" : "ensaio extraordinário"}
          </h3>
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="btn btn-outline btn-sm"
          >
            Fechar
          </button>
        </div>
        <RehearsalForm
          kind={rehearsal.kind}
          users={users}
          fixedOptions={fixedOptions}
          defaults={defaults}
          onSaved={() => setEditing(false)}
        />
      </article>
    );
  }

  return (
    <article
      className={cn(
        "surface space-y-3 p-4 sm:p-5",
        replacing && "bg-secondary/20",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3
            className={cn(
              "text-[15px] font-semibold",
              replacing && "text-muted-foreground line-through decoration-2",
            )}
          >
            {rehearsal.name}
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span className="chip font-mono text-[10px] tabular-nums">
              {formatRehearsalWhen(rehearsal)}
            </span>
            {rehearsal.kind === "extraordinary" && rehearsal.replacesName ? (
              <span className="text-[11px] text-muted-foreground">
                Substitui {rehearsal.replacesName}
              </span>
            ) : null}
          </div>
        </div>
        {canEdit ? (
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="btn btn-secondary btn-sm"
            >
              <Pencil className="size-3.5" aria-hidden="true" />
              Editar
            </button>
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              disabled={pending}
              className="btn btn-outline btn-sm text-destructive"
            >
              <CalendarX2 className="size-3.5" aria-hidden="true" />
              Cancelar
            </button>
          </div>
        ) : null}
      </div>

      {rehearsal.description ? (
        <p
          className={cn(
            "text-xs leading-relaxed text-muted-foreground",
            replacing && "line-through",
          )}
        >
          {rehearsal.description}
        </p>
      ) : null}

      {replacing && rehearsal.replacement ? (
        <div className="rounded-xl border border-primary/25 bg-accent/40 px-3.5 py-3">
          <p className="text-xs font-medium text-accent-foreground">
            Substituído por {rehearsal.replacement.name} em{" "}
            {formatRehearsalDate(rehearsal.replacement.date)} às{" "}
            {rehearsal.replacement.startTime}
          </p>
          {rehearsal.replacement.description ? (
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {rehearsal.replacement.description}
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="space-y-1.5">
        <p className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
          <Users className="size-3.5" aria-hidden="true" />
          Participantes
        </p>
        {rehearsal.participants.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Sem participantes definidos.
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {rehearsal.participants.map((member) => (
              <span
                key={member.id}
                className="inline-flex items-center rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-medium text-secondary-foreground"
              >
                {member.name}
              </span>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Cancelar ${rehearsal.name}?`}
        description="O ensaio deixa de aparecer no quadro e os participantes recebem uma notificação. Esta ação não pode ser anulada."
        confirmLabel="Cancelar ensaio"
        pendingLabel="A cancelar..."
        cancelLabel="Manter ensaio"
        onConfirm={handleCancel}
        pending={pending}
        icon={<CalendarX2 className="size-4.5" aria-hidden="true" />}
      />
    </article>
  );
}
