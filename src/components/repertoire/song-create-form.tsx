"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useFieldArray, useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { createSongAction } from "@/app/repertorio/actions";
import { VersionMediaFields } from "@/components/repertoire/version-media-fields";
import { RhfSelect } from "@/components/ui/form-select";
import { FieldLabelRow, FormField } from "@/components/ui/form-field";
import { mediaFieldsFromUrl } from "@/lib/repertoire/media";
import {
  createSongSchema,
  MUSICAL_KEYS,
  type CreateSongInput,
  type VersionFormInput,
} from "@/lib/repertoire/policy";

export type SongCreatePrefill = {
  title?: string;
  mainArtist?: string;
  link?: string;
};

export function SongCreateForm({
  prefill,
  suggestionId,
}: {
  prefill?: SongCreatePrefill;
  suggestionId?: string;
} = {}) {
  const router = useRouter();
  const emptyVersion: VersionFormInput = {
    label: "",
    performer: "",
    youtubeUrl: "",
    youtubeMusicUrl: "",
    spotifyUrl: "",
    originalKey: "",
    bpm: "",
    musicalKey: "",
    chordsUrl: "",
    chordsVerified: false,
  };
  const prefilledVersion = mediaFieldsFromUrl(prefill?.link);
  const hasPrefill = Boolean(
    prefill?.title || prefill?.mainArtist || prefill?.link,
  );
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateSongInput>({
    mode: "onTouched",
    resolver: zodResolver(createSongSchema),
    defaultValues: {
      bank: hasPrefill ? "external" : "official",
      title: prefill?.title ?? "",
      mainArtist: prefill?.mainArtist ?? "",
      version: { ...emptyVersion, ...prefilledVersion },
      extraVersions: [],
    },
  });
  const { fields, append, remove } = useFieldArray({
    control,
    name: "extraVersions",
  });

  async function onSubmit(values: CreateSongInput) {
    const response = await createSongAction({
      ...values,
      ...(suggestionId ? { suggestionId } : {}),
    });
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
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      {hasPrefill ? (
        <p className="rounded-lg bg-accent/50 px-3.5 py-3 text-xs leading-relaxed text-accent-foreground">
          Dados pré-preenchidos a partir da sugestão. Confirme o artista, o
          banco e o link de mídia antes de guardar.
        </p>
      ) : null}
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

      <div className="max-w-xs space-y-1.5">
        <FieldLabelRow id="bank" label="Banco" error={errors.bank?.message} />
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

      <div className="space-y-4 border-t border-border pt-5">
        <div className="space-y-1">
          <p className="section-title">Primeira versão</p>
          <p className="text-xs text-muted-foreground">
            Associe pelo menos um link de mídia e, se quiser, o tom original,
            BPM, tom e cifra desta versão.
          </p>
        </div>
        <VersionMediaFields
          idPrefix="version"
          registerYoutube={register("version.youtubeUrl")}
          registerYoutubeMusic={register("version.youtubeMusicUrl")}
          registerSpotify={register("version.spotifyUrl")}
          originalKeySelect={
            <RhfSelect
              id="version-original-key"
              control={control}
              name="version.originalKey"
              ariaLabel="Tom original"
              placeholder="Sem tom definido"
              options={[
                { value: "", label: "Sem tom definido" },
                ...MUSICAL_KEYS.map((key) => ({ value: key, label: key })),
              ]}
              error={errors.version?.originalKey?.message}
            />
          }
          registerBpm={register("version.bpm")}
          keySelect={
            <RhfSelect
              id="version-key"
              control={control}
              name="version.musicalKey"
              ariaLabel="Tom desta versão"
              placeholder="Sem tom definido"
              options={[
                { value: "", label: "Sem tom definido" },
                ...MUSICAL_KEYS.map((key) => ({ value: key, label: key })),
              ]}
              error={errors.version?.musicalKey?.message}
            />
          }
          registerChords={register("version.chordsUrl")}
          registerChordsVerified={register("version.chordsVerified")}
          errors={{
            youtubeUrl: errors.version?.youtubeUrl?.message,
            youtubeMusicUrl: errors.version?.youtubeMusicUrl?.message,
            spotifyUrl: errors.version?.spotifyUrl?.message,
            originalKey: errors.version?.originalKey?.message,
            bpm: errors.version?.bpm?.message,
            musicalKey: errors.version?.musicalKey?.message,
            chordsUrl: errors.version?.chordsUrl?.message,
          }}
        />
      </div>

      <div className="space-y-3 border-t border-border pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="section-title">Outras versões (opcional)</p>
            <p className="text-xs text-muted-foreground">
              Cada versão pode ter os seus próprios links, tom e cifra.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              append({
                ...emptyVersion,
                label: `Versão ${fields.length + 2}`,
              })
            }
            className="btn btn-secondary btn-sm"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            Adicionar versão
          </button>
        </div>
        {fields.map((field, index) => (
          <div
            key={field.id}
            className="space-y-3 rounded-xl border border-border bg-secondary/20 p-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium">Versão {index + 2}</p>
              <button
                type="button"
                onClick={() => remove(index)}
                aria-label={`Remover versão ${index + 2}`}
                className="inline-flex size-9 items-center justify-center rounded-full text-destructive transition-colors hover:bg-destructive/10"
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField
                id={`extra-${index}-label`}
                label="Nome da versão"
                required
                maxLength={160}
                error={errors.extraVersions?.[index]?.label?.message}
                {...register(`extraVersions.${index}.label`)}
              />
              <FormField
                id={`extra-${index}-performer`}
                label="Intérprete (opcional)"
                maxLength={160}
                error={errors.extraVersions?.[index]?.performer?.message}
                {...register(`extraVersions.${index}.performer`)}
              />
            </div>
            <VersionMediaFields
              idPrefix={`extra-${index}`}
              registerYoutube={register(`extraVersions.${index}.youtubeUrl`)}
              registerYoutubeMusic={register(
                `extraVersions.${index}.youtubeMusicUrl`,
              )}
              registerSpotify={register(`extraVersions.${index}.spotifyUrl`)}
              originalKeySelect={
                <RhfSelect
                  id={`extra-${index}-original-key`}
                  control={control}
                  name={`extraVersions.${index}.originalKey`}
                  ariaLabel="Tom original"
                  placeholder="Sem tom definido"
                  options={[
                    { value: "", label: "Sem tom definido" },
                    ...MUSICAL_KEYS.map((key) => ({ value: key, label: key })),
                  ]}
                  error={errors.extraVersions?.[index]?.originalKey?.message}
                />
              }
              registerBpm={register(`extraVersions.${index}.bpm`)}
              keySelect={
                <RhfSelect
                  id={`extra-${index}-key`}
                  control={control}
                  name={`extraVersions.${index}.musicalKey`}
                  ariaLabel="Tom desta versão"
                  placeholder="Sem tom definido"
                  options={[
                    { value: "", label: "Sem tom definido" },
                    ...MUSICAL_KEYS.map((key) => ({ value: key, label: key })),
                  ]}
                  error={errors.extraVersions?.[index]?.musicalKey?.message}
                />
              }
              registerChords={register(`extraVersions.${index}.chordsUrl`)}
              registerChordsVerified={register(
                `extraVersions.${index}.chordsVerified`,
              )}
              errors={{
                youtubeUrl: errors.extraVersions?.[index]?.youtubeUrl?.message,
                youtubeMusicUrl:
                  errors.extraVersions?.[index]?.youtubeMusicUrl?.message,
                spotifyUrl: errors.extraVersions?.[index]?.spotifyUrl?.message,
                originalKey:
                  errors.extraVersions?.[index]?.originalKey?.message,
                bpm: errors.extraVersions?.[index]?.bpm?.message,
                musicalKey: errors.extraVersions?.[index]?.musicalKey?.message,
                chordsUrl: errors.extraVersions?.[index]?.chordsUrl?.message,
              }}
            />
          </div>
        ))}
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="btn btn-primary w-full sm:w-auto"
      >
        {isSubmitting ? "A guardar..." : "Guardar música"}
      </button>
    </form>
  );
}
