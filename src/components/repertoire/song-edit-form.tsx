"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {} from "lucide-react";
import {
  updateSongAction,
  type SongFormState,
} from "@/app/repertorio/actions";
import {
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
  chordsUrl: string | null;
  chordsVerified: boolean;
}

export function SongEditForm({
  id,
  bank,
  title,
  mainArtist,
  originalKey,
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
      className="space-y-4"
    >
      <input type="hidden" {...register("id")} />

      <div className="space-y-1.5">
        <label htmlFor="bank" className="text-sm font-medium">
          Banco
        </label>
        <select
          id="bank"
          className={cn(fieldClassName)}
          {...register("bank")}
        >
          <option value="official">Oficial</option>
          <option value="external">Externas</option>
        </select>
        {errors.bank ? (
          <p role="alert" className="text-xs text-destructive">
            {errors.bank?.message}
          </p>
        ) : null}
      </div>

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

      <div className="space-y-1.5">
        <label htmlFor="originalKey" className="text-sm font-medium">
          Tom original
        </label>
        <div className="relative">
          <select
            id="originalKey"
            required
            className={cn(fieldClassName, "appearance-none pr-9")}
            {...register("originalKey")}
          >
            <option value="">Selecione o tom original</option>
            {MUSICAL_KEYS.map((key) => (
              <option key={key} value={key}>
                {key}
              </option>
            ))}
          </select>
        </div>
        {errors.originalKey ? (
          <p role="alert" className="text-xs text-destructive">
            {errors.originalKey.message}
          </p>
        ) : null}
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

      <label className="inline-flex items-center gap-2 text-sm min-h-11">
        <input
          type="checkbox"
          className="size-4 rounded border-input accent-foreground"
          {...register("chordsVerified")}
        />
        Cifra verificada
      </label>

      <FormMessage
        message={result?.error ?? result?.success}
        tone={result?.error ? "error" : "success"}
      />

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full sm:w-auto inline-flex items-center justify-center rounded-full bg-foreground text-background px-5 text-sm font-medium min-h-11 hover:opacity-90 transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isSubmitting ? "Salvando..." : "Salvar alterações"}
      </button>
    </form>
  );
}
