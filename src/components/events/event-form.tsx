"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import {
  createEventAction,
  updateEventAction,
  type EventFormState,
} from "@/app/eventos/actions";
import { FormField, FormMessage, fieldClassName } from "@/components/ui/form-field";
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
      className="space-y-4"
    >
      <FormField
        id="name"
        label="Nome do evento"
        required
        maxLength={160}
        error={errors.name?.message}
        {...register("name")}
      />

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
          <p role="status" className="text-xs text-amber-600 dark:text-amber-400">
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

      <div className="space-y-1.5">
        <label htmlFor="responsibleId" className="text-sm font-medium">
          Responsável (opcional)
        </label>
        <select
          id="responsibleId"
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
        {errors.responsibleId ? (
          <p role="alert" className="text-xs text-destructive">
            {errors.responsibleId.message}
          </p>
        ) : null}
      </div>

      {duplicateFromId ? (
        <p className="text-xs text-muted-foreground">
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
        className="w-full sm:w-auto inline-flex items-center justify-center rounded-full bg-foreground text-background px-5 text-sm font-medium min-h-11 hover:opacity-90 transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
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
