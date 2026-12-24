"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import {
  createEventAction,
  updateEventAction,
  type EventFormState,
} from "@/app/eventos/actions";
import {
  FieldLabelRow,
  FormField,
  FormMessage,
  fieldClassName,
} from "@/components/ui/form-field";
import {
  eventDetailsSchema,
  type EventDetailsInput,
} from "@/lib/events/policy";
import type { UserOption } from "@/lib/events/types";
import { cn } from "@/lib/utils";

interface EventFormProps {
  mode: "create" | "edit";
  eventId?: string;
  duplicateFromId?: string;
  defaultValues: EventDetailsInput;
  users: UserOption[];
  existingDates: string[];
}

export function EventForm({
  mode,
  eventId,
  duplicateFromId,
  defaultValues,
  users,
  existingDates,
}: EventFormProps) {
  const [result, setResult] = useState<EventFormState | null>(null);
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<EventDetailsInput>({
    mode: "onTouched",
    resolver: zodResolver(eventDetailsSchema),
    defaultValues,
  });

  const selectedDate = useWatch({ control, name: "eventDate" });
  const hasDateConflict =
    Boolean(selectedDate) && existingDates.includes(selectedDate);

  async function onSubmit(values: EventDetailsInput) {
    setResult(null);
    const response =
      mode === "create"
        ? await createEventAction({
            ...values,
            duplicateFromId: duplicateFromId ?? "",
          })
        : await updateEventAction({ ...values, id: eventId ?? "" });
    if (response?.error || response?.success) setResult(response);
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="space-y-5"
    >
      <FormField
        id="name"
        label="Nome do evento"
        required
        maxLength={160}
        placeholder="Culto de domingo"
        error={errors.name?.message}
        {...register("name")}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <FormField
            id="eventDate"
            label="Data"
            type="date"
            required
            error={errors.eventDate?.message}
            {...register("eventDate")}
          />
          {hasDateConflict ? (
            <p
              role="status"
              className="rounded-lg bg-warning/10 px-3 py-2 text-xs leading-relaxed text-warning"
            >
              Já existe outro evento nessa data.
            </p>
          ) : null}
        </div>

        <FormField
          id="startTime"
          label="Hora (opcional)"
          type="time"
          error={errors.startTime?.message}
          {...register("startTime")}
        />
      </div>

      <div className="space-y-1.5">
        <FieldLabelRow
          id="responsibleId"
          label="Responsável (opcional)"
          error={errors.responsibleId?.message}
        />
        <select
          id="responsibleId"
          aria-invalid={errors.responsibleId ? true : undefined}
          aria-describedby={
            errors.responsibleId ? "responsibleId-error" : undefined
          }
          className={cn(fieldClassName)}
          {...register("responsibleId")}
        >
          <option value="">Sem responsável</option>
          {users.map((userOption) => (
            <option key={userOption.id} value={userOption.id}>
              {userOption.name}
            </option>
          ))}
        </select>
      </div>

      {duplicateFromId ? (
        <p className="rounded-lg bg-accent/60 px-3.5 py-3 text-xs leading-relaxed text-accent-foreground">
          A duplicação copia membros, atribuições e setlist. Escolha uma nova
          data para o novo evento.
        </p>
      ) : null}

      <FormMessage
        message={result?.error ?? result?.success}
        tone={result?.error ? "error" : "success"}
      />

      <button
        type="submit"
        disabled={isSubmitting}
        className="btn btn-primary w-full sm:w-auto"
      >
        {isSubmitting
          ? "Salvando..."
          : mode === "create"
            ? "Criar evento"
            : "Salvar alterações"}
      </button>
    </form>
  );
}
