"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  addVersionAction,
  type SongFormState,
} from "@/app/repertorio/actions";
import { FormField, FormMessage } from "@/components/ui/form-field";
import {
  createVersionSchema,
  type CreateVersionInput,
} from "@/lib/repertoire/policy";

interface VersionAddFormProps {
  songId: string;
}

export function VersionAddForm({ songId }: VersionAddFormProps) {
  const [result, setResult] = useState<SongFormState | null>(null);
  const [justAdded, setJustAdded] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateVersionInput>({
    mode: "onTouched",
    resolver: zodResolver(createVersionSchema),
    defaultValues: { songId, label: "", performer: "", url: "" },
  });

  async function onSubmit(values: CreateVersionInput) {
    setResult(null);
    setJustAdded(false);
    const response = await addVersionAction(values);
    setResult(response);
    if (response?.success) {
      setJustAdded(true);
      reset({ songId, label: "", performer: "", url: "" });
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
      <input type="hidden" {...register("songId")} />

      <FormField
        id="label"
        label="Nome da versão (opcional)"
        maxLength={160}
        error={errors.label?.message}
        {...register("label")}
      />

      <FormField
        id="performer"
        label="Intérprete (opcional)"
        maxLength={160}
        error={errors.performer?.message}
        {...register("performer")}
      />

      <FormField
        id="url"
        label="Link (http ou https)"
        type="url"
        required
        maxLength={2048}
        placeholder="https://..."
        suppressInvalid={justAdded}
        error={errors.url?.message}
        {...register("url")}
      />

      <FormMessage
        message={result?.error ?? result?.success}
        tone={result?.error ? "error" : "success"}
      />

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full sm:w-auto inline-flex items-center justify-center rounded-full bg-foreground text-background px-5 text-sm font-medium min-h-11 hover:opacity-90 transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isSubmitting ? "Adicionando..." : "Adicionar versão"}
      </button>
    </form>
  );
}
