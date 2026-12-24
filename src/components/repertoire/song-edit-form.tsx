"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  updateSongAction,
  type SongFormState,
} from "@/app/repertorio/actions";
import { FormField, FormMessage, fieldClassName } from "@/components/ui/form-field";
import {
  songDetailsSchema,
  type SongDetailsInput,
} from "@/lib/repertoire/policy";
import { cn } from "@/lib/utils";

interface SongEditFormProps {
  id: string;
  bank: "official" | "external";
  title: string;
  mainArtist: string;
}

export function SongEditForm({
  id,
  bank,
  title,
  mainArtist,
}: SongEditFormProps) {
  const [result, setResult] = useState<SongFormState | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SongDetailsInput>({
    mode: "onTouched",
    resolver: zodResolver(songDetailsSchema),
    defaultValues: { id, bank, title, mainArtist },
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
        <p
          role={errors.bank ? "alert" : undefined}
          className="min-h-5 text-xs text-destructive"
        >
          {errors.bank?.message ?? "\u00a0"}
        </p>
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

      <FormMessage
        message={result?.error ?? result?.success}
        tone={result?.error ? "error" : "success"}
      />

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full sm:w-auto inline-flex items-center justify-center rounded-full bg-foreground text-background px-5 text-sm font-medium min-h-11 hover:opacity-90 transition-opacity disabled:opacity-50"
      >
        {isSubmitting ? "Salvando..." : "Salvar alterações"}
      </button>
    </form>
  );
}
