"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { addVersionAction } from "@/app/repertorio/actions";
import { FormField } from "@/components/ui/form-field";
import {
  createVersionSchema,
  type CreateVersionInput,
} from "@/lib/repertoire/policy";

interface VersionAddFormProps {
  songId: string;
}

export function VersionAddForm({ songId }: VersionAddFormProps) {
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
    setJustAdded(false);
    const response = await addVersionAction(values);
    if (response?.error) {
      toast.error(response.error);
      return;
    }
    if (response?.success) {
      toast.success(response.success);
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
      className="space-y-5"
    >
      <input type="hidden" {...register("songId")} />

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField
          id="label"
          label="Nome da versão (opcional)"
          maxLength={160}
          placeholder="Ao vivo, acústico..."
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
      </div>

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

      <button
        type="submit"
        disabled={isSubmitting}
        className="btn btn-primary w-full sm:w-auto"
      >
        {isSubmitting ? "Adicionando..." : "Adicionar versão"}
      </button>
    </form>
  );
}
