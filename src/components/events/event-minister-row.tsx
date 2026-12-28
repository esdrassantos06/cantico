"use client";

import { useState, type SubmitEvent } from "react";
import { CalendarX2, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { MinisterBadge } from "@/components/events/assignment-badges";
import {
  removeEventMinisterAction,
  upsertEventMinisterAction,
} from "@/app/eventos/actions";
import type { EventMinisterDto } from "@/lib/events/types";
import { cn } from "@/lib/utils";

interface EventMinisterRowProps {
  eventId: string;
  minister: EventMinisterDto;
  canEdit: boolean;
  unavailable?: boolean;
}

export function EventMinisterRow({
  eventId,
  minister,
  canEdit,
  unavailable = false,
}: EventMinisterRowProps) {
  const [editing, setEditing] = useState(false);
  const [assignment, setAssignment] = useState(minister.assignment);
  const [isMinister, setIsMinister] = useState(minister.isMinister);
  const [pending, setPending] = useState(false);

  async function save() {
    setPending(true);
    const result = await upsertEventMinisterAction({
      eventId,
      userId: minister.userId,
      assignment,
      isMinister,
    });
    setPending(false);
    if (result?.error) {
      toast.error(result.error);
      return;
    }
    toast.success("Equipe atualizada.");
    setEditing(false);
  }

  async function remove(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    const result = await removeEventMinisterAction(
      new FormData(event.currentTarget),
    );
    setPending(false);
    if (result?.error) {
      toast.error(result.error);
      return;
    }
    toast.success(result?.success ?? "Membro removido da equipe.");
  }

  function cancel() {
    setAssignment(minister.assignment);
    setIsMinister(minister.isMinister);
    setEditing(false);
  }

  return (
    <div className="py-3 first:pt-0">
      <div className="flex min-h-8 items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{minister.name}</p>
          <div className="mt-0.5 flex min-w-0 items-center gap-1.5">
            <p className="truncate text-xs text-muted-foreground">
              {minister.assignment}
            </p>
            {minister.isMinister ? <MinisterBadge /> : null}
            {unavailable ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2 py-0.5 text-[10px] font-semibold text-destructive">
                <CalendarX2 className="size-3" aria-hidden="true" />
                Indisponível
              </span>
            ) : null}
          </div>
          {unavailable && canEdit && !editing ? (
            <a
              href="#substituir-membro"
              className="mt-1 inline-flex text-[11px] font-medium text-primary underline underline-offset-4"
            >
              Substituir membro
            </a>
          ) : null}
        </div>
        {canEdit && !editing ? (
          <div className="flex shrink-0 items-center gap-0.5">
            <button
              type="button"
              onClick={() => setEditing(true)}
              aria-label={`Editar ${minister.name}`}
              className="inline-flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              <Pencil className="size-4" aria-hidden="true" />
            </button>
            <form onSubmit={remove}>
              <input type="hidden" name="eventId" value={eventId} />
              <input type="hidden" name="userId" value={minister.userId} />
              <button
                type="submit"
                disabled={pending}
                aria-label={`Remover ${minister.name} da equipe`}
                className="inline-flex size-11 items-center justify-center rounded-full text-destructive transition-colors hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </button>
            </form>
          </div>
        ) : null}
      </div>

      {canEdit && editing ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
          noValidate
          className="mt-2 space-y-2"
        >
          <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-end">
            <div className="space-y-1">
              <label
                htmlFor={`assignment-${minister.id}`}
                className="text-xs font-medium text-muted-foreground"
              >
                Função
              </label>
              <input
                id={`assignment-${minister.id}`}
                value={assignment}
                onChange={(event) => setAssignment(event.target.value)}
                maxLength={80}
                required
                disabled={pending}
                placeholder="Ex.: Violão e vocal"
                className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50"
              />
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isMinister}
              disabled={pending}
              onClick={() => setIsMinister((value) => !value)}
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors",
                  isMinister ? "bg-primary" : "bg-secondary",
                )}
              >
                <span
                  className={cn(
                    "inline-block size-4 rounded-full bg-background shadow-sm transition-transform",
                    isMinister
                      ? "translate-x-4.5"
                      : "translate-x-0.5",
                  )}
                />
              </span>
              Ministro
            </button>
            <div className="flex items-center gap-1.5">
              <button
                type="submit"
                disabled={pending || assignment.trim().length === 0}
                className="btn btn-primary btn-sm"
              >
                {pending ? "Salvando..." : "Salvar"}
              </button>
              <button
                type="button"
                onClick={cancel}
                disabled={pending}
                className="btn btn-outline btn-sm"
              >
                Cancelar
              </button>
            </div>
          </div>
        </form>
      ) : null}
    </div>
  );
}
