"use client";

import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { Check, ChevronDown, Search } from "lucide-react";
import {
  addEventSongAction,
  type EventFormState,
} from "@/app/eventos/actions";
import { FormMessage, fieldClassName } from "@/components/ui/form-field";
import {
  addEventSongSchema,
  SETLIST_CATEGORIES,
  SETLIST_CATEGORY_LABELS,
  type AddEventSongInput,
} from "@/lib/events/policy";
import { MUSICAL_KEYS } from "@/lib/repertoire/policy";
import {
  createSongsSearchIndex,
  searchSongIds,
} from "@/lib/search";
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
  const searchIndex = useMemo(() => createSongsSearchIndex(songs), [songs]);
  const filtered = useMemo(() => {
    if (!debouncedQuery.trim()) return songs.slice(0, 12);
    const ids = searchSongIds(searchIndex, debouncedQuery);
    const byId = new Map(songs.map((item) => [item.id, item]));
    return ids
      .map((id) => byId.get(id))
      .filter((item): item is SongWithVersions => item !== undefined)
      .slice(0, 20);
  }, [songs, searchIndex, debouncedQuery]);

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
    setValue("musicalKey", preferredKeys[song.id] ?? "");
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
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="space-y-4"
    >
      <input type="hidden" {...register("eventId")} />
      <input type="hidden" {...register("songId")} />
      <input type="hidden" {...register("versionId")} />

      <div className="space-y-1.5">
        <label htmlFor="song-search" className="text-sm font-medium">
          Buscar música
        </label>
        <div className="relative">
          <Search
            className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="song-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            maxLength={160}
            placeholder="Título, artista ou intérprete..."
            className="w-full h-11 pl-10 pr-4 rounded-lg border border-input bg-background text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
        {filtered.length === 0 ? (
          <p className="text-xs text-muted-foreground py-2">
            Nenhuma música encontrada.
          </p>
        ) : (
          <div className="max-h-56 overflow-y-auto divide-y divide-border rounded-lg border border-border">
            {filtered.map((item) => {
              const active = item.id === selectedSongId;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => selectSong(item)}
                  className={cn(
                    "w-full flex items-center justify-between gap-3 px-3 py-2.5 text-left min-h-11 transition-colors cursor-pointer",
                    active ? "bg-secondary" : "hover:bg-secondary/60",
                  )}
                >
                  <span className="min-w-0">
                    <span className="block text-sm font-medium truncate">
                      {item.title}
                    </span>
                    <span className="block text-xs text-muted-foreground truncate">
                      {item.mainArtist}
                    </span>
                  </span>
                  <span
                    className={cn(
                      "flex items-center gap-1 text-[11px] font-medium shrink-0",
                      active ? "text-primary" : "text-muted-foreground",
                    )}
                  >
                    {active ? (
                      <>
                        <Check className="size-3.5" aria-hidden="true" />
                        Selecionada
                      </>
                    ) : (
                      item.bank === "official" ? "Oficial" : "Externa"
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )}
        {errors.songId ? (
        <p role="alert" className="text-xs text-destructive">
          {errors.songId?.message}
        </p>
      ) : null}
      </div>

      {selectedSong ? (
        <div className="space-y-1.5">
          <label htmlFor="event-version" className="text-sm font-medium">
            Versão
          </label>
          <select
            id="event-version"
            value={selectedVersionId}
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
                {version.label ??
                  (versionIndex === 0 ? "Original" : "Versão")}
                {version.performer ? ` · ${version.performer}` : ""}
              </option>
            ))}
          </select>
          {errors.versionId ? (
        <p role="alert" className="text-xs text-destructive">
          {errors.versionId?.message}
        </p>
      ) : null}
        </div>
      ) : null}

      {selectedSong ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="event-category" className="text-sm font-medium">
              Categoria
            </label>
            <div className="relative">
              <select
                id="event-category"
                className={cn(fieldClassName, "appearance-none pr-9")}
                {...register("category")}
              >
                {SETLIST_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {SETLIST_CATEGORY_LABELS[category]}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground"
                aria-hidden="true"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="event-key" className="text-sm font-medium">
              Tom
            </label>
            <div className="relative">
              <select
                id="event-key"
                required
                className={cn(fieldClassName, "appearance-none pr-9")}
                {...register("musicalKey")}
              >
                <option value="">Selecione o tom</option>
                {MUSICAL_KEYS.map((key) => (
                  <option key={key} value={key}>
                    {key}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground"
                aria-hidden="true"
              />
            </div>
            {errors.musicalKey ? (
              <p role="alert" className="text-xs text-destructive">
                {errors.musicalKey.message}
              </p>
            ) : null}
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
        className="w-full sm:w-auto inline-flex items-center justify-center rounded-full bg-foreground text-background px-5 text-sm font-medium min-h-11 hover:opacity-90 transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isSubmitting ? "Adicionando..." : "Adicionar ao setlist"}
      </button>
    </form>
  );
}
