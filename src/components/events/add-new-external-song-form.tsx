"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  addNewExternalEventSongAction,
  type EventFormState,
} from "@/app/eventos/actions";
import {
  FieldLabelRow,
  FormField,
  FormMessage,
  fieldClassName,
} from "@/components/ui/form-field";
import {
  addNewExternalEventSongSchema,
  SETLIST_CATEGORIES,
  SETLIST_CATEGORY_LABELS,
  type AddNewExternalEventSongInput,
} from "@/lib/events/policy";
import { MUSICAL_KEYS } from "@/lib/repertoire/policy";
import { cn } from "@/lib/utils";

interface AddNewExternalSongFormProps {
  eventId: string;
}

export function AddNewExternalSongForm({
  eventId,
}: AddNewExternalSongFormProps) {
  const [result, setResult] = useState<EventFormState | null>(null);
  const [justAdded, setJustAdded] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AddNewExternalEventSongInput>({
    mode: "onTouched",
    resolver: zodResolver(addNewExternalEventSongSchema),
    defaultValues: {
      eventId,
      title: "",
      mainArtist: "",
      versionUrl: "",
      category: "numbered",
      musicalKey: "",
      bpm: "",
    },
  });

  async function onSubmit(values: AddNewExternalEventSongInput) {
    setResult(null);
    setJustAdded(false);
    const response = await addNewExternalEventSongAction(values);
    setResult(response);
    if (response?.success) {
      setJustAdded(true);
      reset({
        eventId,
        title: "",
        mainArtist: "",
        versionUrl: "",
        category: "numbered",
        musicalKey: "",
        bpm: "",
      });
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      onInput={() => {
        if (justAdded) setJustAdded(false);
      }}
      noValidate
      className="space-y-5"
    >
      <input type="hidden" {...register("eventId")} />

      <FormField
        id="external-title"
        label="Título"
        required
        maxLength={160}
        suppressInvalid={justAdded}
        error={errors.title?.message}
        {...register("title")}
      />

      <FormField
        id="external-artist"
        label="Artista principal"
        required
        maxLength={160}
        suppressInvalid={justAdded}
        error={errors.mainArtist?.message}
        {...register("mainArtist")}
      />

      <FormField
        id="external-url"
        label="Link da gravação (http ou https)"
        type="url"
        required
        maxLength={2048}
        placeholder="https://..."
        suppressInvalid={justAdded}
        error={errors.versionUrl?.message}
        {...register("versionUrl")}
      />

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-1.5">
          <FieldLabelRow
            id="external-category"
            label="Categoria"
            error={errors.category?.message}
          />
          <select
            id="external-category"
            aria-invalid={errors.category ? true : undefined}
            aria-describedby={
              errors.category ? "external-category-error" : undefined
            }
            className={cn(fieldClassName)}
            {...register("category")}
          >
            {SETLIST_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {SETLIST_CATEGORY_LABELS[category]}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <FieldLabelRow
            id="external-key"
            label="Tom"
            error={errors.musicalKey?.message}
          />
          <select
            id="external-key"
            required
            aria-invalid={errors.musicalKey ? true : undefined}
            aria-describedby={
              errors.musicalKey ? "external-key-error" : undefined
            }
            className={cn(fieldClassName)}
            {...register("musicalKey")}
          >
            <option value="">Selecione o tom</option>
            {MUSICAL_KEYS.map((key) => (
              <option key={key} value={key}>
                {key}
              </option>
            ))}
          </select>
        </div>
        <FormField
          id="external-bpm"
          label="BPM (opcional)"
          inputMode="numeric"
          maxLength={3}
          placeholder="Ex.: 120"
          suppressInvalid={justAdded}
          error={errors.bpm?.message}
          {...register("bpm")}
        />
      </div>

      <FormMessage
        message={result?.error ?? result?.success}
        tone={result?.error ? "error" : "success"}
      />

      <button
        type="submit"
        disabled={isSubmitting}
        className="btn btn-primary w-full sm:w-auto"
      >
        {isSubmitting ? "Criando..." : "Criar música externa e adicionar"}
      </button>
    </form>
  );
}
