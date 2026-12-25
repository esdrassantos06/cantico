"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { ExternalLink, Pencil, Trash2 } from "lucide-react";
import {
  deleteVersionAction,
  updateVersionAction,
  type SongFormState,
} from "@/app/repertorio/actions";
import { FormField, FormMessage } from "@/components/ui/form-field";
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
  };
  versionIndex: number;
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
  const [result, setResult] = useState<SongFormState | null>(null);
  const {
    register,
    handleSubmit,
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
      url: version.url,
    },
  });

  const versionTitle =
    version.label ?? (versionIndex === 0 ? "Original" : "Versão");

  function startEditing() {
    setResult(null);
    reset({
      songId,
      versionId: version.id,
      label: version.label ?? "",
      performer: version.performer ?? "",
      url: version.url,
    });
    setEditing(true);
  }

  async function onSubmit(values: UpdateVersionInput) {
    setResult(null);
    const response = await updateVersionAction(values);
    setResult(response);
    if (response?.success) {
      setEditing(false);
      router.refresh();
    }
  }

  if (editing) {
    return (
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="space-y-4 py-4"
      >
        <input type="hidden" {...register("songId")} />
        <input type="hidden" {...register("versionId")} />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id={`${idPrefix}-label`}
            label="Nome da versão (opcional)"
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
        <FormField
          id={`${idPrefix}-url`}
          label="Link (http ou https)"
          type="url"
          required
          maxLength={2048}
          placeholder="https://..."
          error={errors.url?.message}
          {...register("url")}
        />
        <FormMessage
          message={result?.error ?? undefined}
          tone="error"
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className="btn btn-primary btn-sm"
          >
            {isSubmitting ? "Salvando..." : "Salvar versão"}
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => {
              setEditing(false);
              setResult(null);
            }}
            className="btn btn-secondary btn-sm"
          >
            Cancelar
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
        <form action={deleteVersionAction}>
          <input type="hidden" name="songId" value={songId} />
          <input type="hidden" name="versionId" value={version.id} />
          <button
            type="submit"
            aria-label={`Remover versão ${versionTitle}`}
            className="inline-flex size-11 items-center justify-center rounded-full text-destructive transition-colors hover:bg-destructive/10"
          >
            <Trash2 className="size-4" aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
}
