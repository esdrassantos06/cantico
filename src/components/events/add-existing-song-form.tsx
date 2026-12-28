"use client";

import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { Check, Search } from "lucide-react";
import {
  addEventSongAction,
  type EventFormState,
} from "@/app/eventos/actions";
import {
  FieldLabelRow,
  FormMessage,
  fieldClassName,
} from "@/components/ui/form-field";
import {
  addEventSongSchema,
  formatSetlistVersionOption,
  SETLIST_CATEGORIES,
  SETLIST_CATEGORY_LABELS,
  type AddEventSongInput,
} from "@/lib/events/policy";
import { MUSICAL_KEYS } from "@/lib/repertoire/policy";
import { createSongsSearchIndex, searchSongIds } from "@/lib/search";
import { useDebouncedValue } from "@/lib/search/use-debounced-value";
import type { SongWithVersions } from "@/lib/repertoire/types";
import { cn } from "@/lib/utils";

interface AddExistingSongFormProps {
  eventId: string;
  songs: SongWithVersions[];
  preferredKeys: Record<string, string>;
}

export function AddExistingSongForm({
  eventId,
  songs,
  preferredKeys,
}: AddExistingSongFormProps) {
  const [result, setResult] = useState<EventFormState | null>(null);
  const [query, setQuery] = useState("");
  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<AddEventSongInput>({
    mode: "onTouched",
    resolver: zodResolver(addEventSongSchema),
    defaultValues: {
      eventId,
      songId: "",
      versionId: "",
      category: "numbered",
      musicalKey: "",
    },
  });

  const selectedSongId = useWatch({ control, name: "songId" });
  const selectedVersionId = useWatch({ control, name: "versionId" });
  const selectedSong = useMemo(
    () => songs.find((item) => item.id === selectedSongId) ?? null,
    [songs, selectedSongId],
  );

  const debouncedQuery = useDebouncedValue(query);
  const normalizedQuery = debouncedQuery.trim();
  const searchIndex = useMemo(
    () => (normalizedQuery ? createSongsSearchIndex(songs) : null),
    [songs, normalizedQuery],
  );
  const filtered = useMemo(() => {
    if (!normalizedQuery || !searchIndex) return songs.slice(0, 12);
    const ids = searchSongIds(searchIndex, normalizedQuery);
    const byId = new Map(songs.map((item) => [item.id, item]));
    return ids
      .map((id) => byId.get(id))
      .filter((item): item is SongWithVersions => item !== undefined)
      .slice(0, 20);
  }, [songs, searchIndex, normalizedQuery]);

  function selectSong(song: SongWithVersions) {
    if (selectedSongId === song.id) {
      setValue("songId", "");
      setValue("versionId", "");
      setValue("musicalKey", "");
      clearErrors(["songId", "versionId", "musicalKey"]);
      return;
    }
    setValue("songId", song.id, { shouldValidate: true });
    setValue("versionId", song.versions[0]?.id ?? "", {
      shouldValidate: true,
    });
    setValue("musicalKey", preferredKeys[song.id] ?? song.originalKey ?? "");
  }

  async function onSubmit(values: AddEventSongInput) {
    setResult(null);
    const response = await addEventSongAction(values);
    setResult(response);
    if (response?.success) {
      reset({
        eventId,
        songId: "",
        versionId: "",
        category: "numbered",
        musicalKey: "",
      });
      setQuery("");
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <input type="hidden" {...register("eventId")} />
      <input type="hidden" {...register("songId")} />
      <input type="hidden" {...register("versionId")} />

      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor="song-search" className="text-sm font-medium text-foreground">
            Buscar música
          </label>
          {errors.songId ? (
            <p
              id="songId-error"
              role="alert"
              className="text-right text-[11px] leading-4 font-medium text-destructive"
            >
              {errors.songId.message}
            </p>
          ) : null}
        </div>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            id="song-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            maxLength={160}
            aria-invalid={errors.songId ? true : undefined}
            aria-describedby={errors.songId ? "songId-error" : undefined}
            aria-controls="song-results"
            enterKeyHint="search"
            autoComplete="off"
            placeholder="Título, artista ou intérprete..."
            className="h-11 w-full rounded-lg border border-input bg-background pr-4 pl-10 text-sm placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          />
        </div>
        <p role="status" aria-live="polite" className="sr-only">
          {filtered.length === 0
            ? "Nenhuma música encontrada."
            : `${filtered.length} ${
                filtered.length === 1
                  ? "música disponível"
                  : "músicas disponíveis"
              }.`}
        </p>
        {filtered.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border px-4 py-3 text-xs text-muted-foreground">
            Nenhuma música encontrada.
          </p>
        ) : (
          <div
            id="song-results"
            role="group"
            aria-label="Músicas encontradas"
            className="max-h-60 divide-y divide-border overflow-y-auto rounded-xl border border-border bg-background"
          >
            {filtered.map((item) => {
              const active = item.id === selectedSongId;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => selectSong(item)}
                  className={cn(
                    "flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors",
                    active ? "bg-accent" : "hover:bg-secondary/60",
                  )}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">
                      {item.title}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {item.mainArtist}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    {item.versions.length > 1 ? (
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap",
                          active
                            ? "bg-background/70 text-accent-foreground"
                            : "bg-secondary text-foreground",
                        )}
                      >
                        {item.versions.length} versões
                      </span>
                    ) : null}
                    <span
                      className={cn(
                        "flex items-center gap-1 text-[11px] font-medium",
                        active
                          ? "text-accent-foreground"
                          : "text-muted-foreground",
                      )}
                    >
                      {active ? (
                        <>
                          <Check className="size-3.5" aria-hidden="true" />
                          Selecionada
                        </>
                      ) : item.bank === "official" ? (
                        "Oficial"
                      ) : (
                        "Externa"
                      )}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {selectedSong ? (
        <div className="grid gap-4 rounded-xl border border-border bg-secondary/40 p-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <FieldLabelRow
              id="event-version"
              label="Versão"
              error={errors.versionId?.message}
            />
            <select
              id="event-version"
              value={selectedVersionId}
              aria-invalid={errors.versionId ? true : undefined}
              aria-describedby={
                errors.versionId ? "event-version-error" : undefined
              }
              onChange={(event) =>
                setValue("versionId", event.target.value, {
                  shouldValidate: true,
                })
              }
              className={cn(fieldClassName)}
            >
              {selectedSong.versions.length === 0 ? (
                <option value="">Sem versões cadastradas</option>
              ) : null}
              {selectedSong.versions.map((version, versionIndex) => (
                <option key={version.id} value={version.id}>
                  {formatSetlistVersionOption(
                    version,
                    selectedSong.mainArtist,
                    versionIndex,
                  )}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <FieldLabelRow
              id="event-category"
              label="Categoria"
              error={errors.category?.message}
            />
            <select
              id="event-category"
              aria-invalid={errors.category ? true : undefined}
              aria-describedby={
                errors.category ? "event-category-error" : undefined
              }
              className={cn(fieldClassName)}
              {...register("category")}
            >
              {SETLIST_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {SETLIST_CATEGORY_LABELS[category]}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <FieldLabelRow
              id="event-key"
              label="Tom"
              error={errors.musicalKey?.message}
            />
            <select
              id="event-key"
              required
              aria-invalid={errors.musicalKey ? true : undefined}
              aria-describedby={
                errors.musicalKey ? "event-key-error" : undefined
              }
              className={cn(fieldClassName)}
              {...register("musicalKey")}
            >
              <option value="">Selecione o tom</option>
              {MUSICAL_KEYS.map((key) => (
                <option key={key} value={key}>
                  {key}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <span className="text-sm font-medium text-foreground">BPM</span>
            <p className="flex h-11 items-center font-mono text-sm text-foreground tabular-nums">
              {selectedSong.bpm ? `${selectedSong.bpm} BPM` : "-"}
            </p>
          </div>
        </div>
      ) : null}

      <FormMessage
        message={result?.error ?? result?.success}
        tone={result?.error ? "error" : "success"}
      />

      <button
        type="submit"
        disabled={isSubmitting || !selectedSongId || !selectedVersionId}
        className="btn btn-primary w-full sm:w-auto"
      >
        {isSubmitting ? "Adicionando..." : "Adicionar ao setlist"}
      </button>
    </form>
  );
}
