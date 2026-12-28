"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  createEventAction,
  updateEventAction,
} from "@/app/eventos/actions";
import {
  FieldLabelRow,
  FormField,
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
  const router = useRouter();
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
  const selectedEventType = useWatch({ control, name: "eventType" });
  const hasDateConflict =
    Boolean(selectedDate) && existingDates.includes(selectedDate);

  async function onSubmit(values: EventDetailsInput) {
    const response =
      mode === "create"
        ? await createEventAction({
            ...values,
            duplicateFromId: duplicateFromId ?? "",
          })
        : await updateEventAction({ ...values, id: eventId ?? "" });
    if (response?.error) {
      toast.error(response.error);
      return;
    }
    if (response?.warning) {
      toast.warning(response.warning);
      return;
    }
    if (response?.success) {
      toast.success(response.success);
      if (response.eventId) {
        router.push(`/eventos/${response.eventId}`);
        router.refresh();
      }
    }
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

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="eventType" className="text-sm font-medium">
            Tipo
          </label>
          <select id="eventType" className={cn(fieldClassName)} {...register("eventType")}>
            <option value="service">Culto ou evento</option>
            <option value="meeting">Reunião</option>
          </select>
          {errors.eventType?.message ? (
            <p role="alert" className="text-[11px] font-medium text-destructive">
              {errors.eventType.message}
            </p>
          ) : null}
        </div>
        {selectedEventType === "meeting" ? (
          <div className="space-y-1.5">
            <label htmlFor="meetingType" className="text-sm font-medium">
              Tipo de reunião
            </label>
            <select
              id="meetingType"
              className={cn(fieldClassName)}
              {...register("meetingType")}
            >
              <option value="extraordinary_meeting">Reunião Extraordinária</option>
              <option value="monthly_meeting">Reunião Mensal</option>
              <option value="technical_rehearsal">Ensaio Técnico</option>
            </select>
            {errors.meetingType?.message ? (
              <p role="alert" className="text-[11px] font-medium text-destructive">
                {errors.meetingType.message}
              </p>
            ) : null}
          </div>
        ) : null}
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
