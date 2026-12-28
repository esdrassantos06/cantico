"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { addNewExternalEventSongAction } from "@/app/eventos/actions";
import { FieldLabelRow, FormField } from "@/components/ui/form-field";
import { FormNumberField } from "@/components/ui/form-controls";
import { RhfSelect } from "@/components/ui/form-select";
import {
  addNewExternalEventSongSchema,
  SETLIST_CATEGORIES,
  SETLIST_CATEGORY_LABELS,
  type AddNewExternalEventSongInput,
} from "@/lib/events/policy";
import { BPM_MAX, BPM_MIN, MUSICAL_KEYS } from "@/lib/repertoire/policy";

interface AddNewExternalSongFormProps {
  eventId: string;
}

export function AddNewExternalSongForm({
  eventId,
}: AddNewExternalSongFormProps) {
  const [justAdded, setJustAdded] = useState(false);
  const {
    register,
    control,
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
    setJustAdded(false);
    const response = await addNewExternalEventSongAction(values);
    if (response?.error) {
      toast.error(response.error);
      return;
    }
    if (response?.success) {
      toast.success(response.success);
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
          <RhfSelect
            id="external-category"
            control={control}
            name="category"
            ariaLabel="Categoria"
            options={SETLIST_CATEGORIES.map((category) => ({
              value: category,
              label: SETLIST_CATEGORY_LABELS[category],
            }))}
            error={errors.category?.message}
          />
        </div>
        <div className="space-y-1.5">
          <FieldLabelRow
            id="external-key"
            label="Tom"
            error={errors.musicalKey?.message}
          />
          <RhfSelect
            id="external-key"
            control={control}
            name="musicalKey"
            ariaLabel="Tom"
            placeholder="Selecione o tom"
            options={[
              { value: "", label: "Selecione o tom" },
              ...MUSICAL_KEYS.map((key) => ({ value: key, label: key })),
            ]}
            error={errors.musicalKey?.message}
          />
        </div>
        <FormNumberField
          id="external-bpm"
          label="BPM (opcional)"
          min={BPM_MIN}
          max={BPM_MAX}
          step={1}
          placeholder="Ex.: 120"
          error={errors.bpm?.message}
          {...register("bpm")}
        />
      </div>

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
