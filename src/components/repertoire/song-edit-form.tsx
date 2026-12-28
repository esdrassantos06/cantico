"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  updateSongAction,
  type SongFormState,
} from "@/app/repertorio/actions";
import {
  FieldLabelRow,
  FormField,
  FormMessage,
  fieldClassName,
} from "@/components/ui/form-field";
import {
  MUSICAL_KEYS,
  songDetailsSchema,
  type SongDetailsInput,
} from "@/lib/repertoire/policy";
import { cn } from "@/lib/utils";

interface SongEditFormProps {
  id: string;
  bank: "official" | "external";
  title: string;
  mainArtist: string;
  originalKey: string | null;
  bpm: number | null;
  chordsUrl: string | null;
  chordsVerified: boolean;
}

export function SongEditForm({
  id,
  bank,
  title,
  mainArtist,
  originalKey,
  bpm,
  chordsUrl,
  chordsVerified,
}: SongEditFormProps) {
  const [result, setResult] = useState<SongFormState | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SongDetailsInput>({
    mode: "onTouched",
    resolver: zodResolver(songDetailsSchema),
    defaultValues: {
      id,
      bank,
      title,
      mainArtist,
      originalKey: originalKey ?? "",
      bpm: bpm !== null ? String(bpm) : "",
      chordsUrl: chordsUrl ?? "",
      chordsVerified,
    },
  });

  async function onSubmit(values: SongDetailsInput) {
    setResult(null);
    const response = await updateSongAction(values);
    setResult(response);
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="space-y-5"
    >
      <input type="hidden" {...register("id")} />

      <FormField
        id="title"
        label="Título"
        required
        maxLength={160}
        error={errors.title?.message}
        {...register("title")}
      />

      <FormField
        id="mainArtist"
        label="Artista principal"
        required
        maxLength={160}
        error={errors.mainArtist?.message}
        {...register("mainArtist")}
      />

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-1.5">
          <FieldLabelRow
            id="originalKey"
            label="Tom original (opcional)"
            error={errors.originalKey?.message}
          />
          <select
            id="originalKey"
            aria-invalid={errors.originalKey ? true : undefined}
            aria-describedby={
              errors.originalKey ? "originalKey-error" : undefined
            }
            className={cn(fieldClassName)}
            {...register("originalKey")}
          >
            <option value="">Sem tom definido</option>
            {MUSICAL_KEYS.map((key) => (
              <option key={key} value={key}>
                {key}
              </option>
            ))}
          </select>
        </div>

        <FormField
          id="bpm"
          label="BPM (opcional)"
          inputMode="numeric"
          maxLength={3}
          placeholder="Ex.: 120"
          error={errors.bpm?.message}
          {...register("bpm")}
        />

        <div className="space-y-1.5">
          <FieldLabelRow
            id="bank"
            label="Banco"
            error={errors.bank?.message}
          />
          <select
            id="bank"
            aria-invalid={errors.bank ? true : undefined}
            aria-describedby={errors.bank ? "bank-error" : undefined}
            className={cn(fieldClassName)}
            {...register("bank")}
          >
            <option value="official">Oficial</option>
            <option value="external">Externas</option>
          </select>
        </div>
      </div>

      <FormField
        id="chordsUrl"
        label="Link da cifra (CifraClub, opcional)"
        type="url"
        maxLength={2048}
        placeholder="https://www.cifraclub.com.br/..."
        error={errors.chordsUrl?.message}
        {...register("chordsUrl")}
      />

      <div className="flex min-h-11 items-center gap-2.5">
        <input
          id="chordsVerified"
          type="checkbox"
          className="size-4 rounded border-input accent-primary"
          {...register("chordsVerified")}
        />
        <label htmlFor="chordsVerified" className="cursor-pointer text-sm">
          Cifra verificada
        </label>
      </div>

      <FormMessage
        message={result?.error ?? result?.success}
        tone={result?.error ? "error" : "success"}
      />

      <div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="btn btn-primary w-full sm:w-auto"
        >
          {isSubmitting ? "Salvando..." : "Salvar alterações"}
        </button>
      </div>
    </form>
  );
}
