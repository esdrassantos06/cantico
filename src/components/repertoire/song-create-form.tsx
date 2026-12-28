"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createSongAction } from "@/app/repertorio/actions";
import {
  FieldLabelRow,
  FormField,
  fieldClassName,
} from "@/components/ui/form-field";
import {
  createSongSchema,
  MUSICAL_KEYS,
  type CreateSongInput,
} from "@/lib/repertoire/policy";
import { cn } from "@/lib/utils";

export function SongCreateForm() {
  const router = useRouter();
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
      originalKey: "",
      bpm: "",
      chordsUrl: "",
      chordsVerified: false,
      versionUrl: "",
    },
  });

  async function onSubmit(values: CreateSongInput) {
    const response = await createSongAction(values);
    if (response?.error) {
      toast.error(response.error);
      return;
    }
    if (response?.success) {
      toast.success(response.success);
      router.push(
        response.songId ? `/repertorio/${response.songId}` : "/repertorio",
      );
      router.refresh();
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="space-y-5"
    >
      <FormField
        id="title"
        label="Título"
        required
        maxLength={160}
        placeholder="Nome da música"
        error={errors.title?.message}
        {...register("title")}
      />

      <FormField
        id="mainArtist"
        label="Artista principal"
        required
        maxLength={160}
        placeholder="Intérprete ou banda"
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

      <div className="space-y-4 border-t border-border pt-5">
        <div className="space-y-1">
          <p className="section-title">Primeira versão</p>
          <p className="text-xs text-muted-foreground">
            Associe uma gravação para o setlist e o modo de palco.
          </p>
        </div>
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

      <button
        type="submit"
        disabled={isSubmitting}
        className="btn btn-primary w-full sm:w-auto"
      >
        {isSubmitting ? "Salvando..." : "Salvar música"}
      </button>
    </form>
  );
}
