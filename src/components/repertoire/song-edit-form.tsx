"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { updateSongAction } from "@/app/repertorio/actions";
import {
  FieldLabelRow,
  FormField,
} from "@/components/ui/form-field";
import { RhfSelect } from "@/components/ui/form-select";
import {
  MUSICAL_KEYS,
  songDetailsSchema,
  type SongDetailsInput,
} from "@/lib/repertoire/policy";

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
  const {
    register,
    control,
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
    const response = await updateSongAction(values);
    if (response?.error) toast.error(response.error);
    else if (response?.success) toast.success(response.success);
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
          <RhfSelect
            id="originalKey"
            control={control}
            name="originalKey"
            ariaLabel="Tom original"
            placeholder="Sem tom definido"
            options={[
              { value: "", label: "Sem tom definido" },
              ...MUSICAL_KEYS.map((key) => ({ value: key, label: key })),
            ]}
            error={errors.originalKey?.message}
          />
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
          <RhfSelect
            id="bank"
            control={control}
            name="bank"
            ariaLabel="Banco"
            options={[
              { value: "official", label: "Oficial" },
              { value: "external", label: "Externas" },
            ]}
            error={errors.bank?.message}
          />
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

      <div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="btn btn-primary w-full sm:w-auto"
        >
          {isSubmitting ? "A guardar..." : "Guardar alterações"}
        </button>
      </div>
    </form>
  );
}
