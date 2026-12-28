"use client";

import { useRef, useTransition, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { saveRehearsalAction } from "@/app/ensaios/actions";
import { fieldClassName } from "@/components/ui/form-field";
import { FormSelect } from "@/components/ui/form-select";
import {
  WEEKDAY_LABELS,
  type RehearsalKind,
} from "@/lib/rehearsals/policy";
import { cn } from "@/lib/utils";

export type RehearsalFormDefaults = {
  id?: string;
  name: string;
  weekday: number | null;
  date: string | null;
  startTime: string;
  description: string | null;
  replacesRehearsalId: string | null;
  participantIds: string[];
};

export function RehearsalForm({
  kind,
  users = [],
  fixedOptions,
  defaults,
  onSaved,
}: {
  kind: RehearsalKind;
  users?: { id: string; name: string }[];
  fixedOptions: { id: string; name: string; weekday: number | null; startTime: string }[];
  defaults?: RehearsalFormDefaults;
  onSaved?: () => void;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();
  const editing = Boolean(defaults?.id);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    startTransition(async () => {
      const result = await saveRehearsalAction(new FormData(form));
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(result.success ?? "Ensaio guardado.");
      if (!editing) formRef.current?.reset();
      onSaved?.();
      router.refresh();
    });
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      className="space-y-4"
    >
      <input type="hidden" name="kind" value={kind} />
      {defaults?.id ? (
        <input type="hidden" name="id" value={defaults.id} />
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor={`rehearsal-name-${defaults?.id ?? kind}`} className="text-sm font-medium">
            Nome
          </label>
          <input
            id={`rehearsal-name-${defaults?.id ?? kind}`}
            name="name"
            required
            maxLength={120}
            defaultValue={defaults?.name ?? ""}
            placeholder={kind === "fixed" ? "Ensaio geral" : "Ensaio extraordinário"}
            disabled={pending}
            className={fieldClassName}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor={`rehearsal-time-${defaults?.id ?? kind}`} className="text-sm font-medium">
            Hora
          </label>
          <input
            id={`rehearsal-time-${defaults?.id ?? kind}`}
            name="startTime"
            type="time"
            required
            defaultValue={defaults?.startTime ?? "20:00"}
            disabled={pending}
            className={fieldClassName}
          />
        </div>
        {kind === "fixed" ? (
          <div className="space-y-1.5">
            <label htmlFor={`rehearsal-weekday-${defaults?.id ?? kind}`} className="text-sm font-medium">
              Dia da semana
            </label>
            <FormSelect
              id={`rehearsal-weekday-${defaults?.id ?? kind}`}
              name="weekday"
              defaultValue={String(defaults?.weekday ?? 4)}
              disabled={pending}
              ariaLabel="Dia da semana"
              options={WEEKDAY_LABELS.map((label, index) => ({
                value: String(index),
                label,
              }))}
            />
          </div>
        ) : (
          <>
            <div className="space-y-1.5">
              <label htmlFor={`rehearsal-date-${defaults?.id ?? kind}`} className="text-sm font-medium">
                Data
              </label>
              <input
                id={`rehearsal-date-${defaults?.id ?? kind}`}
                name="date"
                type="date"
                required
                defaultValue={defaults?.date ?? ""}
                disabled={pending}
                className={fieldClassName}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor={`rehearsal-replaces-${defaults?.id ?? kind}`} className="text-sm font-medium">
                Substitui um ensaio fixo (opcional)
              </label>
              <FormSelect
                id={`rehearsal-replaces-${defaults?.id ?? kind}`}
                name="replacesRehearsalId"
                defaultValue={defaults?.replacesRehearsalId ?? ""}
                disabled={pending}
                ariaLabel="Ensaio fixo a substituir"
                options={[
                  { value: "", label: "Não substitui nenhum" },
                  ...fixedOptions.map((item) => ({
                    value: item.id,
                    label: `${item.name} · ${WEEKDAY_LABELS[item.weekday ?? 0]} às ${item.startTime}`,
                  })),
                ]}
              />
            </div>
          </>
        )}
      </div>
      <div className="space-y-1.5">
        <label htmlFor={`rehearsal-description-${defaults?.id ?? kind}`} className="text-sm font-medium">
          Descrição (opcional)
        </label>
        <textarea
          id={`rehearsal-description-${defaults?.id ?? kind}`}
          name="description"
          rows={2}
          maxLength={500}
          defaultValue={defaults?.description ?? ""}
          disabled={pending}
          className="w-full rounded-lg border border-input bg-background px-3.5 py-2.5 text-sm placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50"
        />
      </div>
      {kind === "extraordinary" ? (
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">
            Membros a notificar (opcional)
          </legend>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Se não escolher ninguém, o ensaio extraordinário notifica e lembra
            todos os membros da organização.
          </p>
          {users.length > 0 ? (
            <div className="grid max-h-48 gap-1 overflow-y-auto rounded-xl border border-border bg-background p-2 sm:grid-cols-2">
              {users.map((member) => (
                <label
                  key={member.id}
                  className="flex min-h-10 cursor-pointer items-center gap-2 rounded-lg px-2 text-sm hover:bg-secondary/60"
                >
                  <input
                    type="checkbox"
                    name="participantIds"
                    value={member.id}
                    defaultChecked={defaults?.participantIds.includes(member.id)}
                    disabled={pending}
                    className="size-4 rounded border-input accent-primary"
                  />
                  <span className="truncate">{member.name}</span>
                </label>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              Nenhum membro disponível.
            </p>
          )}
        </fieldset>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className={cn("btn btn-primary w-full sm:w-auto")}
      >
        <Save className="size-4" aria-hidden="true" />
        {pending
          ? "A guardar..."
          : editing
            ? "Guardar alterações"
            : kind === "fixed"
              ? "Adicionar ensaio fixo"
              : "Adicionar ensaio extraordinário"}
      </button>
    </form>
  );
}
