"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {ExternalLink, Pencil, Plus, Search, Upload} from "lucide-react";
import { setPreferredKeyAction } from "@/app/repertorio/actions";
import { MUSICAL_KEYS } from "@/lib/repertoire/policy";
import {
  createSongsSearchIndex,
  searchSongIds,
} from "@/lib/search";
import { useDebouncedValue } from "@/lib/search/use-debounced-value";
import type { SongWithVersions } from "@/lib/repertoire/types";
import { cn } from "@/lib/utils";

interface RepertoireClientProps {
  officialSongs: SongWithVersions[];
  externalSongs: SongWithVersions[];
  preferredKeys: Record<string, string>;
  isAdmin: boolean;
}

export function RepertoireClient({
  officialSongs,
  externalSongs,
  preferredKeys: initialPreferredKeys,
  isAdmin,
}: RepertoireClientProps) {
  const [bank, setBank] = useState<"official" | "external">("official");
  const [query, setQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [preferredKeys, setPreferredKeys] = useState(initialPreferredKeys);
  const [error, setError] = useState<string | null>(null);

  const songs = bank === "official" ? officialSongs : externalSongs;
  const debouncedQuery = useDebouncedValue(query);
  const searchIndex = useMemo(() => createSongsSearchIndex(songs), [songs]);
  const filtered = useMemo(() => {
    if (!debouncedQuery.trim()) return songs;
    const ids = new Set(searchSongIds(searchIndex, debouncedQuery));
    return songs.filter((song) => ids.has(song.id));
  }, [songs, searchIndex, debouncedQuery]);

  async function handleKeyChange(songId: string, value: string) {
    setError(null);
    const previous = preferredKeys[songId];
    setPreferredKeys((current) => {
      const next = { ...current };
      if (value) next[songId] = value;
      else delete next[songId];
      return next;
    });

    const result = await setPreferredKeyAction({
      songId,
      key: value || null,
    });
    if (result?.error) {
      setError(result.error);
      setPreferredKeys((current) => {
        const next = { ...current };
        if (previous) next[songId] = previous;
        else delete next[songId];
        return next;
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3 pb-4 border-b border-border">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.03em]">
            Repertório
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Músicas agrupadas com seleção de gravação.
          </p>
        </div>
        {isAdmin ? (
          <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
            <Link
              href="/repertorio/importar"
              className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3.5 text-xs font-medium min-h-11 hover:opacity-80 transition-opacity"
            >
              <Upload className="size-3.5" aria-hidden="true" />
              Importar
            </Link>
            <Link
              href="/repertorio/nova"
              className="inline-flex items-center gap-1.5 rounded-full bg-foreground text-background px-4 text-xs font-medium min-h-11 hover:opacity-90 transition-opacity"
            >
              <Plus className="size-4" aria-hidden="true" />
              Adicionar
            </Link>
          </div>
        ) : null}
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar título, artista ou intérprete..."
            aria-label="Buscar músicas"
            maxLength={160}
            className="w-full h-11 pl-10 pr-4 rounded-full border border-input bg-background text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        <div
          role="tablist"
          aria-label="Banco de músicas"
          className="inline-flex rounded-full bg-secondary p-1 h-11 self-start"
        >
          <button
            type="button"
            role="tab"
            aria-selected={bank === "official"}
            onClick={() => setBank("official")}
            className={cn(
              "px-4 rounded-full text-xs font-medium transition-colors",
              bank === "official"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            Oficial
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={bank === "external"}
            onClick={() => setBank("external")}
            className={cn(
              "px-4 rounded-full text-xs font-medium transition-colors",
              bank === "external"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            Externas
          </button>
        </div>
      </div>

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <div className="divide-y divide-border">
        {filtered.length === 0 ? (
          <div className="py-12 text-center space-y-1">
            <p className="text-sm font-medium">Nenhuma música encontrada</p>
            <p className="text-xs text-muted-foreground">
              Tente outro termo ou alterne entre Oficial e Externas.
            </p>
          </div>
        ) : (
          filtered.map((song) => {
            const isExpanded = expandedId === song.id;
            const preferredKey = preferredKeys[song.id];
            return (
              <div key={song.id} className="py-1">
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : song.id)}
                  aria-expanded={isExpanded}
                  className="w-full flex items-center justify-between gap-3 py-3.5 text-left min-h-14 hover:opacity-80 transition-opacity"
                >
                  <div className="min-w-0">
                    <p className="text-[15px] font-medium truncate">
                      {song.title}
                    </p>
                    <p className="text-xs text-muted-foreground truncate mt-0.5">
                      {song.mainArtist} · {song.versions.length}{" "}
                      {song.versions.length === 1 ? "versão" : "versões"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-mono font-semibold tabular-nums">
                      {preferredKey ?? song.originalKey ?? "-"}
                    </span>
                  </div>
                </button>

                {isExpanded ? (
                  <div className="pl-4 pb-3 space-y-3 border-l border-border ml-1.5">
                    {song.versions.length === 0 ? (
                      <p className="text-xs text-muted-foreground py-1.5">
                        Nenhuma versão cadastrada.
                      </p>
                    ) : (
                      song.versions.map((version, versionIndex) => (
                        <div
                          key={version.id}
                          className="flex items-center justify-between gap-3 py-1.5"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-medium truncate">
                              {version.label ??
                                (versionIndex === 0 ? "Original" : "Versão")}
                            </p>
                            <p className="text-xs text-muted-foreground truncate">
                              {version.performer ?? song.mainArtist}
                            </p>
                          </div>
                          <a
                            href={version.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline py-2 px-2 shrink-0"
                          >
                            Ouvir
                            <ExternalLink className="size-3.5" aria-hidden="true" />
                          </a>
                        </div>
                      ))
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="text-xs text-muted-foreground">
                          Tom original:{" "}
                          <span className="font-mono">
                            {song.originalKey ?? "-"}
                          </span>
                        </span>
                        {song.chordsUrl ? (
                          <a
                            href={song.chordsUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs font-medium text-primary hover:underline py-1"
                          >
                            Cifra{song.chordsVerified ? " · verificada" : ""}
                          </a>
                        ) : null}
                        <label
                          htmlFor={`key-${song.id}`}
                          className="text-xs text-muted-foreground"
                        >
                          Tom preferido
                        </label>
                        <select
                          id={`key-${song.id}`}
                          value={preferredKey ?? ""}
                          onChange={(event) =>
                            void handleKeyChange(song.id, event.target.value)
                          }
                          className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <option value="">Sem preferência</option>
                          {MUSICAL_KEYS.map((key) => (
                            <option key={key} value={key}>
                              {key}
                            </option>
                          ))}
                        </select>
                      </div>
                      {isAdmin ? (
                        <Link
                          href={`/repertorio/${song.id}`}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline py-2 px-1"
                        >
                          <Pencil className="size-3.5" aria-hidden="true" />
                          Editar
                        </Link>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
