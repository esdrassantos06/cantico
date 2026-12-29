"use client";

import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { Check, Search } from "lucide-react";
import { toast } from "sonner";
import { addEventSongAction } from "@/app/eventos/actions";
import { FieldLabelRow } from "@/components/ui/form-field";
import { FormSelect, RhfSelect } from "@/components/ui/form-select";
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
  emptyMessage?: string;
}

export function AddExistingSongForm({
  eventId,
  songs,
  preferredKeys,
  emptyMessage = "Nenhuma música encontrada.",
}: AddExistingSongFormProps) {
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
    const response = await addEventSongAction(values);
    if (response?.error) {
      toast.error(response.error);
      return;
    }
    if (response?.success) {
      toast.success(response.success);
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
          <label
            htmlFor="song-search"
            className="text-sm font-medium text-foreground"
          >
            Pesquisar música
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
            aria-controls={filtered.length > 0 ? "song-results" : undefined}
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
            {emptyMessage}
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
            <FormSelect
              id="event-version"
              value={selectedVersionId}
              onValueChange={(value) =>
                setValue("versionId", value, { shouldValidate: true })
              }
              ariaLabel="Versão"
              placeholder="Sem versões registadas"
              options={
                selectedSong.versions.length === 0
                  ? [{ value: "", label: "Sem versões registadas" }]
                  : selectedSong.versions.map((version, versionIndex) => ({
                      value: version.id,
                      label: formatSetlistVersionOption(
                        version,
                        selectedSong.mainArtist,
                        versionIndex,
                      ),
                    }))
              }
              error={errors.versionId?.message}
            />
          </div>

          <div className="space-y-1.5">
            <FieldLabelRow
              id="event-category"
              label="Categoria"
              error={errors.category?.message}
            />
            <RhfSelect
              id="event-category"
              control={control}
              name="category"
              ariaLabel="Categoria"
              options={SETLIST_CATEGORIES.map((category) => ({
                value: category,
                label: SETLIST_CATEGORY_LABELS[category],
              }))}
              error={errors.category?.message}
            />
          </div>

          <div className="space-y-1.5">
            <FieldLabelRow
              id="event-key"
              label="Tom"
              error={errors.musicalKey?.message}
            />
            <RhfSelect
              id="event-key"
              control={control}
              name="musicalKey"
              ariaLabel="Tom"
              placeholder="Selecione o tom"
              options={[
                { value: "", label: "Selecione o tom" },
                ...MUSICAL_KEYS.map((key) => ({ value: key, label: key })),
              ]}
              error={errors.musicalKey?.message}
            />
          </div>

          <div className="space-y-1.5">
            <span className="text-sm font-medium text-foreground">BPM</span>
            <p className="flex h-11 items-center font-mono text-sm text-foreground tabular-nums">
              {selectedSong.bpm ? `${selectedSong.bpm} BPM` : "-"}
            </p>
          </div>
        </div>
      ) : null}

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
