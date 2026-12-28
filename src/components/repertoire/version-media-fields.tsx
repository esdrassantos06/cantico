"use client";

import type { UseFormRegisterReturn } from "react-hook-form";
import { FieldLabelRow, fieldClassName } from "@/components/ui/form-field";
import { MUSICAL_KEYS } from "@/lib/repertoire/policy";
import { cn } from "@/lib/utils";

export function VersionMediaFields({
  idPrefix,
  registerYoutube,
  registerYoutubeMusic,
  registerSpotify,
  registerKey,
  registerChords,
  registerChordsVerified,
  errors,
}: {
  idPrefix: string;
  registerYoutube: UseFormRegisterReturn;
  registerYoutubeMusic: UseFormRegisterReturn;
  registerSpotify: UseFormRegisterReturn;
  registerKey: UseFormRegisterReturn;
  registerChords: UseFormRegisterReturn;
  registerChordsVerified: UseFormRegisterReturn;
  errors: {
    youtubeUrl?: string;
    youtubeMusicUrl?: string;
    spotifyUrl?: string;
    musicalKey?: string;
    chordsUrl?: string;
  };
}) {
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1">
          <FieldLabelRow id={`${idPrefix}-youtube`} label="YouTube" error={errors.youtubeUrl} />
          <input
            id={`${idPrefix}-youtube`}
            type="url"
            maxLength={2048}
            placeholder="https://youtube.com/watch?v=..."
            aria-invalid={errors.youtubeUrl ? true : undefined}
            className={cn(fieldClassName, errors.youtubeUrl && "border-destructive/60")}
            {...registerYoutube}
          />
        </div>
        <div className="space-y-1">
          <FieldLabelRow id={`${idPrefix}-youtube-music`} label="YouTube Music" error={errors.youtubeMusicUrl} />
          <input
            id={`${idPrefix}-youtube-music`}
            type="url"
            maxLength={2048}
            placeholder="https://music.youtube.com/watch?v=..."
            aria-invalid={errors.youtubeMusicUrl ? true : undefined}
            className={cn(fieldClassName, errors.youtubeMusicUrl && "border-destructive/60")}
            {...registerYoutubeMusic}
          />
        </div>
        <div className="space-y-1">
          <FieldLabelRow id={`${idPrefix}-spotify`} label="Spotify" error={errors.spotifyUrl} />
          <input
            id={`${idPrefix}-spotify`}
            type="url"
            maxLength={2048}
            placeholder="https://open.spotify.com/track/..."
            aria-invalid={errors.spotifyUrl ? true : undefined}
            className={cn(fieldClassName, errors.spotifyUrl && "border-destructive/60")}
            {...registerSpotify}
          />
        </div>
      </div>
      <p className="text-[11px] leading-relaxed text-muted-foreground">
        Informe pelo menos um link de mídia (YouTube, YouTube Music ou Spotify)
        para ouvir e usar o preview. A cifra é o link separado para tocar.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <FieldLabelRow id={`${idPrefix}-key`} label="Tom desta versão (opcional)" error={errors.musicalKey} />
          <select
            id={`${idPrefix}-key`}
            aria-invalid={errors.musicalKey ? true : undefined}
            className={fieldClassName}
            {...registerKey}
          >
            <option value="">Sem tom definido</option>
            {MUSICAL_KEYS.map((key) => (
              <option key={key} value={key}>
                {key}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <FieldLabelRow id={`${idPrefix}-chords`} label="Link da cifra (opcional)" error={errors.chordsUrl} />
          <input
            id={`${idPrefix}-chords`}
            type="url"
            maxLength={2048}
            placeholder="https://www.cifraclub.com.br/..."
            aria-invalid={errors.chordsUrl ? true : undefined}
            className={cn(fieldClassName, errors.chordsUrl && "border-destructive/60")}
            {...registerChords}
          />
        </div>
      </div>
      <div className="flex min-h-11 items-center gap-2.5">
        <input
          id={`${idPrefix}-chords-verified`}
          type="checkbox"
          className="size-4 rounded border-input accent-primary"
          {...registerChordsVerified}
        />
        <label htmlFor={`${idPrefix}-chords-verified`} className="cursor-pointer text-sm">
          Cifra verificada
        </label>
      </div>
    </div>
  );
}
