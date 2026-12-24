"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { ChevronDown } from "lucide-react";
import {
  addNewExternalEventSongAction,
  type EventFormState,
} from "@/app/eventos/actions";
import { FormField, FormMessage, fieldClassName } from "@/components/ui/form-field";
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
      className="space-y-4"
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

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="external-category" className="text-sm font-medium">
            Categoria
          </label>
          <div className="relative">
            <select
              id="external-category"
              className={cn(fieldClassName, "appearance-none pr-9")}
              {...register("category")}
            >
              {SETLIST_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {SETLIST_CATEGORY_LABELS[category]}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground"
              aria-hidden="true"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="external-key" className="text-sm font-medium">
            Tom
          </label>
          <div className="relative">
            <select
              id="external-key"
              required
              className={cn(fieldClassName, "appearance-none pr-9")}
              {...register("musicalKey")}
            >
              <option value="">Selecione o tom</option>
              {MUSICAL_KEYS.map((key) => (
                <option key={key} value={key}>
                  {key}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground"
              aria-hidden="true"
            />
          </div>
          {errors.musicalKey ? (
            <p role="alert" className="text-xs text-destructive">
              {errors.musicalKey.message}
            </p>
          ) : null}
        </div>
      </div>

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
          ? "Criando..."
          : "Criar música externa e adicionar"}
      </button>
    </form>
  );
}
