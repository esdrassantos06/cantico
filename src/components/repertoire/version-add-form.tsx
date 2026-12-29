"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { addVersionAction } from "@/app/repertorio/actions";
import { VersionMediaFields } from "@/components/repertoire/version-media-fields";
import { RhfSelect } from "@/components/ui/form-select";
import { MUSICAL_KEYS } from "@/lib/repertoire/policy";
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
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateVersionInput>({
    mode: "onTouched",
    resolver: zodResolver(createVersionSchema),
    defaultValues: {
      songId,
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
    },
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
      reset({
        songId,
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
      <input type="hidden" {...register("songId")} />

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField
          id="label"
          label="Nome da versão"
          required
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

      <VersionMediaFields
        idPrefix="new-version"
        registerYoutube={register("youtubeUrl")}
        registerYoutubeMusic={register("youtubeMusicUrl")}
        registerSpotify={register("spotifyUrl")}
        originalKeySelect={
          <RhfSelect
            id="new-version-original-key"
            control={control}
            name="originalKey"
            ariaLabel="Tom original"
            placeholder="Sem tom definido"
            options={[
              { value: "", label: "Sem tom definido" },
              ...MUSICAL_KEYS.map((key) => ({ value: key, label: key })),
            ]}
          />
        }
        registerBpm={register("bpm")}
        keySelect={
          <RhfSelect
            id="new-version-key"
            control={control}
            name="musicalKey"
            ariaLabel="Tom desta versão"
            placeholder="Sem tom definido"
            options={[
              { value: "", label: "Sem tom definido" },
              ...MUSICAL_KEYS.map((key) => ({ value: key, label: key })),
            ]}
          />
        }
        registerChords={register("chordsUrl")}
        registerChordsVerified={register("chordsVerified")}
        errors={{
          youtubeUrl: errors.youtubeUrl?.message,
          youtubeMusicUrl: errors.youtubeMusicUrl?.message,
          spotifyUrl: errors.spotifyUrl?.message,
          originalKey: errors.originalKey?.message,
          bpm: errors.bpm?.message,
          musicalKey: errors.musicalKey?.message,
          chordsUrl: errors.chordsUrl?.message,
        }}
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
