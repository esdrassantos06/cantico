"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  createSongAction,
  type SongFormState,
} from "@/app/repertorio/actions";
import { FormField, FormMessage, fieldClassName } from "@/components/ui/form-field";
import {
  createSongSchema,
  type CreateSongInput,
} from "@/lib/repertoire/policy";
import { cn } from "@/lib/utils";

export function SongCreateForm() {
  const [result, setResult] = useState<SongFormState | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateSongInput>({
    mode: "onTouched",
    resolver: zodResolver(createSongSchema),
    defaultValues: {
      bank: "official",
      title: "",
      mainArtist: "",
      versionUrl: "",
    },
  });

  async function onSubmit(values: CreateSongInput) {
    setResult(null);
    const response = await createSongAction(values);
    if (response?.error) setResult(response);
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="space-y-4"
    >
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

      <div className="pt-2 border-t border-border space-y-4">
        <p className="text-sm font-medium text-muted-foreground">
          Primeira versão
        </p>
        <FormField
          id="versionUrl"
          label="Link da primeira versão (http ou https)"
          type="url"
          required
          maxLength={2048}
          placeholder="https://..."
          error={errors.versionUrl?.message}
          {...register("versionUrl")}
        />
      </div>

      <FormMessage message={result?.error} />

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full sm:w-auto inline-flex items-center justify-center rounded-full bg-foreground text-background px-5 text-sm font-medium min-h-11 hover:opacity-90 transition-opacity disabled:opacity-50"
      >
        {isSubmitting ? "Salvando..." : "Salvar música"}
      </button>
    </form>
  );
}
