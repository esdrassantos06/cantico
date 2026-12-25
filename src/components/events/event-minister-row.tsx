"use client";

import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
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
}

export function EventMinisterRow({
  eventId,
  minister,
  canEdit,
}: EventMinisterRowProps) {
  const [editing, setEditing] = useState(false);
  const [assignment, setAssignment] = useState(minister.assignment);
  const [isMinister, setIsMinister] = useState(minister.isMinister);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setPending(true);
    setError(null);
    const result = await upsertEventMinisterAction({
      eventId,
      userId: minister.userId,
      assignment,
      isMinister,
    });
    setPending(false);
    if (result?.error) {
      setError(result.error);
      return;
    }
    setEditing(false);
  }

  function cancel() {
    setAssignment(minister.assignment);
    setIsMinister(minister.isMinister);
    setError(null);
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
          </div>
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
            <form action={removeEventMinisterAction}>
              <input type="hidden" name="eventId" value={eventId} />
              <input type="hidden" name="userId" value={minister.userId} />
              <button
                type="submit"
                aria-label={`Remover ${minister.name} da equipe`}
                className="inline-flex size-11 items-center justify-center rounded-full text-destructive transition-colors hover:bg-destructive/10"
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
                      ? "translate-x-[18px]"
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
          {error ? (
            <p role="alert" className="text-xs font-medium text-destructive">
              {error}
            </p>
          ) : null}
        </form>
      ) : null}
    </div>
  );
}
