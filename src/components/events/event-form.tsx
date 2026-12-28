"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  createEventAction,
  updateEventAction,
} from "@/app/eventos/actions";
import { FieldLabelRow, FormField } from "@/components/ui/form-field";
import { FormDateField, FormTimeField } from "@/components/ui/form-controls";
import { RhfSelect } from "@/components/ui/form-select";
import {
  EVENT_TYPES,
  EVENT_TYPE_LABELS,
  MEETING_TYPES,
  MEETING_TYPE_LABELS,
  eventDetailsSchema,
  type EventDetailsInput,
} from "@/lib/events/policy";
import type { UserOption } from "@/lib/events/types";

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
          <FormDateField
            id="eventDate"
            label="Data"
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

        <FormTimeField
          id="startTime"
          label="Hora (opcional)"
          error={errors.startTime?.message}
          {...register("startTime")}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="eventType" className="text-sm font-medium">
            Tipo
          </label>
          <RhfSelect
            id="eventType"
            control={control}
            name="eventType"
            options={EVENT_TYPES.map((type) => ({
              value: type,
              label: EVENT_TYPE_LABELS[type],
            }))}
            ariaLabel="Tipo de evento"
            error={errors.eventType?.message}
          />
        </div>
        {selectedEventType === "meeting" ? (
          <div className="space-y-1.5">
            <label htmlFor="meetingType" className="text-sm font-medium">
              Tipo de reunião
            </label>
            <RhfSelect
              id="meetingType"
              control={control}
              name="meetingType"
              options={MEETING_TYPES.map((type) => ({
                value: type,
                label: MEETING_TYPE_LABELS[type],
              }))}
              ariaLabel="Tipo de reunião"
              error={errors.meetingType?.message}
            />
          </div>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <FieldLabelRow
          id="responsibleId"
          label="Responsável (opcional)"
          error={errors.responsibleId?.message}
        />
        <RhfSelect
          id="responsibleId"
          control={control}
          name="responsibleId"
          options={[
            { value: "", label: "Sem responsável" },
            ...users.map((userOption) => ({
              value: userOption.id,
              label: userOption.name,
            })),
          ]}
          ariaLabel="Responsável"
          error={errors.responsibleId?.message}
        />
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
          ? "A guardar..."
          : mode === "create"
            ? "Criar evento"
            : "Guardar alterações"}
      </button>
    </form>
  );
}
