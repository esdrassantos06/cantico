"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { toast } from "sonner";
import {
  ChevronDown,
  Download,
  ExternalLink,
  Music2,
  Pencil,
  Plus,
  Printer,
  Search,
  Upload,
} from "lucide-react";
import { setPreferredKeyAction } from "@/app/repertorio/actions";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { TRANSITION_BASE } from "@/lib/motion";
import { paginate } from "@/lib/pagination";
import { formatBpm, MUSICAL_KEYS } from "@/lib/repertoire/policy";
import {
  createSongsSearchIndex,
  searchSongIds,
} from "@/lib/search";
import { useDebouncedValue } from "@/lib/search/use-debounced-value";
import type { SongWithVersions } from "@/lib/repertoire/types";
import { cn } from "@/lib/utils";
import { SongBpmBadge } from "@/components/ui/song-bpm-badge";
import { MediaPreviewButton } from "@/components/repertoire/media-preview-button";

function formatDatePt(date: string): string {
  const [year, month, day] = date.split("-");
  if (!year || !month || !day) return date;
  return `${day}/${month}/${year}`;
}

interface RepertoireClientProps {
  officialSongs: SongWithVersions[];
  externalSongs: SongWithVersions[];
  preferredKeys: Record<string, string>;
  allTags: { id: string; name: string; color: string | null }[];
  isAdmin: boolean;
}

export function RepertoireClient({
  officialSongs,
  externalSongs,
  preferredKeys: initialPreferredKeys,
  allTags,
  isAdmin,
}: RepertoireClientProps) {
  const [bank, setBank] = useState<"official" | "external">("official");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [preferredKeys, setPreferredKeys] = useState(initialPreferredKeys);
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const prefersReduced = useReducedMotion();

  const songs = bank === "official" ? officialSongs : externalSongs;
  const debouncedQuery = useDebouncedValue(query);
  const normalizedQuery = debouncedQuery.trim();
  const searchIndex = useMemo(
    () => (normalizedQuery ? createSongsSearchIndex(songs) : null),
    [songs, normalizedQuery],
  );
  const filtered = useMemo(() => {
    const searchIds =
      normalizedQuery && searchIndex
        ? new Set(searchSongIds(searchIndex, normalizedQuery))
        : null;
    return songs.filter((song) => {
      if (searchIds && !searchIds.has(song.id)) return false;
      if (selectedTagIds.length === 0) return true;
      const songTagIds = new Set((song.tags ?? []).map((tag) => tag.id));
      return selectedTagIds.every((tagId) => songTagIds.has(tagId));
    });
  }, [songs, searchIndex, normalizedQuery, selectedTagIds]);
  const result = paginate(filtered, page, 20);

  async function handleKeyChange(songId: string, value: string) {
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
      toast.error(result.error);
      setPreferredKeys((current) => {
        const next = { ...current };
        if (previous) next[songId] = previous;
        else delete next[songId];
        return next;
      });
      return;
    }
    toast.success(
      value ? "Tom preferido atualizado." : "Tom preferido removido.",
      { duration: 1500 },
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Repertório"
        description="Músicas agrupadas com seleção de gravação."
        actions={
          isAdmin ? (
            <>
              <Link
                href="/repertorio/imprimir"
                prefetch
                className="btn btn-secondary btn-sm"
              >
                <Printer className="size-3.5" aria-hidden="true" />
                Imprimir
              </Link>
              <a
                href="/repertorio/exportar"
                download
                className="btn btn-secondary btn-sm"
              >
                <Download className="size-3.5" aria-hidden="true" />
                CSV
              </a>
              <Link href="/repertorio/importar" prefetch className="btn btn-secondary btn-sm">
                <Upload className="size-3.5" aria-hidden="true" />
                Importar
              </Link>
              <Link href="/repertorio/nova" prefetch className="btn btn-primary btn-sm">
                <Plus className="size-4" aria-hidden="true" />
                Adicionar
              </Link>
            </>
          ) : undefined
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
              setExpandedId(null);
            }}
            placeholder="Buscar título, artista ou intérprete..."
            aria-label="Buscar músicas"
            enterKeyHint="search"
            autoComplete="off"
            maxLength={160}
            className="h-11 w-full rounded-full border border-input bg-background pl-10 pr-4 text-sm placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          />
        </div>

        <SegmentedTabs
          idBase="repertoire-bank"
          ariaLabel="Banco de músicas"
          layoutId="repertoire-bank-pill"
          value={bank}
          onValueChange={(nextBank) => {
            setBank(nextBank as "official" | "external");
            setPage(1);
            setExpandedId(null);
          }}
          items={[
            { value: "official", label: "Oficial" },
            { value: "external", label: "Externas" },
          ]}
          className="grid shrink-0 grid-cols-2 gap-1 rounded-xl bg-secondary p-1 sm:w-auto sm:min-w-56"
        />
      </div>

      {allTags.length > 0 ? (
        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Filtrar por tags"
        >
          <span className="text-xs font-medium text-muted-foreground">
            Tags:
          </span>
          {allTags.map((tag) => {
            const active = selectedTagIds.includes(tag.id);
            return (
              <button
                key={tag.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setPage(1);
                  setExpandedId(null);
                  setSelectedTagIds((current) =>
                    current.includes(tag.id)
                      ? current.filter((id) => id !== tag.id)
                      : [...current, tag.id],
                  );
                }}
                className={cn(
                  "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors",
                  active
                    ? "border-primary/40 bg-accent text-accent-foreground"
                    : "border-border bg-background text-muted-foreground hover:bg-secondary",
                )}
              >
                <span
                  className="size-2 rounded-full"
                  style={{ backgroundColor: tag.color ?? "var(--primary)" }}
                  aria-hidden="true"
                />
                {tag.name}
              </button>
            );
          })}
          {selectedTagIds.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                setSelectedTagIds([]);
                setPage(1);
              }}
              className="text-xs font-medium text-primary underline underline-offset-4"
            >
              Limpar tags
            </button>
          ) : null}
        </div>
      ) : null}

      <div
        id="repertoire-bank-panel"
        role="tabpanel"
        aria-labelledby={`repertoire-bank-tab-${bank}`}
        className="space-y-4"
      >
        <p role="status" aria-live="polite" className="sr-only">
          {filtered.length === 0
            ? "Nenhuma música encontrada."
            : `${filtered.length} ${
                filtered.length === 1
                  ? "música encontrada"
                  : "músicas encontradas"
              }.`}
        </p>
      {filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title="Nenhuma música encontrada"
          description="Tente outro termo ou alterne entre Oficial e Externas."
        />
      ) : (
        <div className="space-y-4">
          <motion.div
            key={`${bank}-${debouncedQuery}-${result.page}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={TRANSITION_BASE}
            className="surface divide-y divide-border overflow-hidden"
          >
            {result.items.map((song) => {
            const isExpanded = expandedId === song.id;
            const preferredKey = preferredKeys[song.id];
            return (
              <div key={song.id} className="px-4 sm:px-5">
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : song.id)}
                  aria-expanded={isExpanded}
                  aria-controls={
                    isExpanded ? `song-panel-${song.id}` : undefined
                  }
                  className="flex min-h-14 w-full items-center justify-between gap-3 py-3.5 text-left transition-colors hover:bg-secondary/40"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground"
                      aria-hidden="true"
                    >
                      <Music2 className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-medium">
                        {song.title}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {song.mainArtist} · {song.versions.length}{" "}
                        {song.versions.length === 1 ? "versão" : "versões"}
                        {song.lastSung
                          ? ` · última vez ${formatDatePt(song.lastSung.date)}`
                          : ""}
                      </p>
                      {song.tags && song.tags.length > 0 ? (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {song.tags.map((tag) => (
                            <span
                              key={tag.id}
                              className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-secondary-foreground"
                            >
                              <span
                                className="size-1.5 rounded-full"
                                style={{
                                  backgroundColor:
                                    tag.color ?? "var(--primary)",
                                }}
                                aria-hidden="true"
                              />
                              {tag.name}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="inline-flex items-center justify-center rounded-full bg-accent px-2.5 py-1 font-mono text-xs font-semibold text-accent-foreground tabular-nums">
                      {preferredKey ?? song.originalKey ?? "-"}
                    </span>
                    <SongBpmBadge bpm={song.bpm} />
                    <ChevronDown
                      className={cn(
                        "size-4 text-muted-foreground transition-transform",
                        isExpanded && "rotate-180",
                      )}
                      aria-hidden="true"
                    />
                  </div>
                </button>

                {isExpanded ? (
                  <motion.div
                    id={`song-panel-${song.id}`}
                    initial={
                      prefersReduced ? { opacity: 0 } : { height: 0, opacity: 0 }
                    }
                    animate={
                      prefersReduced
                        ? { opacity: 1 }
                        : { height: "auto", opacity: 1 }
                    }
                    transition={TRANSITION_BASE}
                    className="overflow-hidden"
                  >
                    <div className="space-y-3 pb-4">
                    <div className="space-y-1 rounded-xl border border-border bg-secondary/40 p-2">
                      {song.versions.length === 0 ? (
                        <p className="px-2 py-2 text-xs text-muted-foreground">
                          Nenhuma versão cadastrada.
                        </p>
                      ) : (
                        song.versions.map((version, versionIndex) => (
                          <div
                            key={version.id}
                            className="flex items-center justify-between gap-3 rounded-lg px-2 py-1.5"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-medium">
                                {version.label ??
                                  (versionIndex === 0 ? "Original" : "Versão")}
                              </p>
                              <p className="truncate text-xs text-muted-foreground">
                                {version.performer ?? song.mainArtist}
                              </p>
                              <MediaPreviewButton
                                url={version.url}
                                title={`${song.title} · ${version.label ?? "Original"}`}
                              />
                            </div>
                            <a
                              href={version.url}
                              target="_blank"
                              rel="noreferrer"
                              aria-label={`Abrir ${version.label ?? "versão"} numa nova janela`}
                              className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
                            >
                              <ExternalLink className="size-3.5" aria-hidden="true" />
                            </a>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                      <span className="text-xs text-muted-foreground">
                        Tom original:{" "}
                        <span className="font-mono font-medium text-foreground">
                          {song.originalKey ?? "-"}
                        </span>
                      </span>
                      <span className="text-xs text-muted-foreground">
                        BPM:{" "}
                        <span className="font-mono font-medium text-foreground">
                          {formatBpm(song.bpm) ?? "-"}
                        </span>
                      </span>
                      {song.lastSung ? (
                        <span className="text-xs text-muted-foreground">
                          Última vez cantada:{" "}
                          <span className="font-medium text-foreground">
                            {formatDatePt(song.lastSung.date)}
                          </span>
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          Ainda sem registo em eventos finalizados
                        </span>
                      )}
                      {song.chordsUrl ? (
                        <a
                          href={song.chordsUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-11 items-center gap-1 text-xs font-medium text-primary hover:underline"
                        >
                          Cifra{song.chordsVerified ? " · verificada" : ""}
                        </a>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <div className="flex items-center gap-2">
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
                          className="h-11 rounded-lg border border-input bg-background px-3 font-mono text-xs focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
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
                          prefetch
                          className="btn btn-secondary btn-sm"
                        >
                          <Pencil className="size-3.5" aria-hidden="true" />
                          Editar
                        </Link>
                      ) : null}
                    </div>
                    </div>
                  </motion.div>
                ) : null}
              </div>
            );
          })}
          </motion.div>
          <Pagination
            page={result.page}
            totalPages={result.totalPages}
            totalItems={result.totalItems}
            itemLabel="músicas"
            onPrevious={() => {
              setPage(result.page - 1);
              setExpandedId(null);
            }}
            onNext={() => {
              setPage(result.page + 1);
              setExpandedId(null);
            }}
          />
        </div>
      )}
      </div>
    </div>
  );
}
