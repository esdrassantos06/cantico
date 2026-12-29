"use client";

import { useId, useState, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { ExternalLink, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  deleteVersionAction,
  updateVersionAction,
} from "@/app/repertorio/actions";
import { VersionMediaFields } from "@/components/repertoire/version-media-fields";
import { RhfSelect } from "@/components/ui/form-select";
import { MUSICAL_KEYS } from "@/lib/repertoire/policy";
import { FormField } from "@/components/ui/form-field";
import {
  updateVersionSchema,
  type UpdateVersionInput,
} from "@/lib/repertoire/policy";

interface VersionEditRowProps {
  songId: string;
  mainArtist: string;
  version: {
    id: string;
    label: string | null;
    performer: string | null;
    url: string;
    youtubeUrl?: string | null;
    youtubeMusicUrl?: string | null;
    spotifyUrl?: string | null;
    originalKey?: string | null;
    bpm?: number | null;
    musicalKey?: string | null;
    chordsUrl?: string | null;
    chordsVerified?: boolean;
  };
  versionIndex: number;
}

function initialMedia(version: VersionEditRowProps["version"]) {
  const url = version.url;
  const isYoutubeMusic = url.includes("music.youtube.com");
  const isYoutube =
    !isYoutubeMusic &&
    (url.includes("youtube.com") || url.includes("youtu.be"));
  const isSpotify = url.includes("open.spotify.com");
  return {
    youtubeUrl: version.youtubeUrl ?? (isYoutube ? url : ""),
    youtubeMusicUrl: version.youtubeMusicUrl ?? (isYoutubeMusic ? url : ""),
    spotifyUrl: version.spotifyUrl ?? (isSpotify ? url : ""),
    originalKey: version.originalKey ?? "",
    bpm:
      version.bpm !== null && version.bpm !== undefined
        ? String(version.bpm)
        : "",
    musicalKey: version.musicalKey ?? "",
    chordsUrl: version.chordsUrl ?? "",
    chordsVerified: version.chordsVerified ?? false,
  };
}

export function VersionEditRow({
  songId,
  mainArtist,
  version,
  versionIndex,
}: VersionEditRowProps) {
  const router = useRouter();
  const idPrefix = useId();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<UpdateVersionInput>({
    mode: "onTouched",
    resolver: zodResolver(updateVersionSchema),
    defaultValues: {
      songId,
      versionId: version.id,
      label: version.label ?? "",
      performer: version.performer ?? "",
      ...initialMedia(version),
    },
  });

  const versionTitle =
    version.label ?? (versionIndex === 0 ? "Original" : "Versão");

  function startEditing() {
    reset({
      songId,
      versionId: version.id,
      label: version.label ?? "",
      performer: version.performer ?? "",
      ...initialMedia(version),
    });
    setEditing(true);
  }

  async function onSubmit(values: UpdateVersionInput) {
    const response = await updateVersionAction(values);
    if (response?.error) {
      toast.error(response.error);
      return;
    }
    if (response?.success) {
      toast.success(response.success);
      setEditing(false);
      router.refresh();
    }
  }

  async function onDelete(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (deleting) return;
    setDeleting(true);
    const response = await deleteVersionAction(
      new FormData(event.currentTarget),
    );
    setDeleting(false);
    if (response?.error) {
      toast.error(response.error);
      return;
    }
    toast.success(response?.success ?? "Versão removida.");
    router.refresh();
  }

  if (editing) {
    return (
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="my-2 space-y-4 rounded-xl border border-primary/30 bg-secondary/30 p-4"
      >
        <input type="hidden" {...register("songId")} />
        <input type="hidden" {...register("versionId")} />
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border pb-3">
          <div className="min-w-0 space-y-1">
            <p className="section-title flex items-center gap-2">
              <Pencil className="size-4 text-primary" aria-hidden="true" />
              <span className="min-w-0 break-words">
                A editar versão {versionTitle}
              </span>
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Está a alterar uma versão já existente. Ao guardar, os dados
              atuais desta versão são substituídos.
            </p>
          </div>
          <span className="chip shrink-0 bg-accent text-accent-foreground">
            Em edição
          </span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id={`${idPrefix}-label`}
            label={
              versionIndex > 0 ? "Nome da versão" : "Nome da versão (opcional)"
            }
            required={versionIndex > 0}
            maxLength={160}
            placeholder="Ao vivo, acústico..."
            error={errors.label?.message}
            {...register("label")}
          />
          <FormField
            id={`${idPrefix}-performer`}
            label="Intérprete (opcional)"
            maxLength={160}
            error={errors.performer?.message}
            {...register("performer")}
          />
        </div>
        <VersionMediaFields
          idPrefix={`${idPrefix}-media`}
          registerYoutube={register("youtubeUrl")}
          registerYoutubeMusic={register("youtubeMusicUrl")}
          registerSpotify={register("spotifyUrl")}
          originalKeySelect={
            <RhfSelect
              id={`${idPrefix}-media-original-key`}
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
              id={`${idPrefix}-media-key`}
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
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className="btn btn-primary btn-sm"
          >
            {isSubmitting ? "A guardar..." : "Guardar alterações"}
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => setEditing(false)}
            className="btn btn-secondary btn-sm"
          >
            Cancelar edição
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="flex min-h-16 items-center justify-between gap-3 py-3.5">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{versionTitle}</p>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">
          {version.performer ?? mainArtist}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <a
          href={version.url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          aria-label={`Ouvir ${versionTitle}`}
        >
          <ExternalLink className="size-4" aria-hidden="true" />
        </a>
        <button
          type="button"
          onClick={startEditing}
          aria-label={`Editar versão ${versionTitle}`}
          className="inline-flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <Pencil className="size-4" aria-hidden="true" />
        </button>
        <form onSubmit={onDelete}>
          <input type="hidden" name="songId" value={songId} />
          <input type="hidden" name="versionId" value={version.id} />
          <button
            type="submit"
            disabled={deleting}
            aria-label={`Remover versão ${versionTitle}`}
            className="inline-flex size-11 items-center justify-center rounded-full text-destructive transition-colors hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Trash2 className="size-4" aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
}
