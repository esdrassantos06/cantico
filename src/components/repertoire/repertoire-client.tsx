"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { toast } from "sonner";
import {
  ChevronDown,
  Disc3,
  Download,
  ExternalLink,
  Music2,
  Pencil,
  Plus,
  Printer,
  Search,
  SlidersHorizontal,
  Upload,
} from "lucide-react";
import { setPreferredKeyAction } from "@/app/repertorio/actions";
import { MediaPreviewButton } from "@/components/repertoire/media-preview-button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { SongBpmBadge } from "@/components/ui/song-bpm-badge";
import { SelectMenu } from "@/components/ui/select-menu";
import { TRANSITION_BASE } from "@/lib/motion";
import { paginate } from "@/lib/pagination";
import { formatBpm, MUSICAL_KEYS } from "@/lib/repertoire/policy";
import { parseMediaUrl } from "@/lib/repertoire/media";
import { createSongsSearchIndex, searchSongIds } from "@/lib/search";
import { useDebouncedValue } from "@/lib/search/use-debounced-value";
import type { SongWithVersions } from "@/lib/repertoire/types";
import { cn } from "@/lib/utils";

type BankKey = "official" | "external";

const BANK_COPY: Record<
  BankKey,
  {
    title: string;
    description: string;
    icon: ReactNode;
    iconClassName: string;
  }
> = {
  official: {
    title: "Repertório Oficial",
    description:
      "Músicas aprovadas para a organização. É o banco principal usado nas escalas e setlists dos eventos.",
    icon: <Music2 className="size-4.5" aria-hidden="true" />,
    iconClassName: "bg-accent text-accent-foreground",
  },
  external: {
    title: "Músicas Externas",
    description:
      "Músicas fora do repertório oficial, usadas pontualmente em eventos ou como alternativa. O setlist limita quantas externas entram por evento.",
    icon: <Disc3 className="size-4.5" aria-hidden="true" />,
    iconClassName: "bg-secondary text-secondary-foreground",
  },
};

function formatDatePt(date: string): string {
  const [year, month, day] = date.split("-");
  if (!year || !month || !day) return date;
  return `${day}/${month}/${year}`;
}

function songCountLabel(count: number, total: number): string {
  const noun = count === 1 ? "música" : "músicas";
  return count === total ? `${total} ${noun}` : `${count} de ${total} ${noun}`;
}

function SongItem({
  song,
  preferredKey,
  isAdmin,
  isExpanded,
  onToggle,
  onKeyChange,
  prefersReduced,
}: {
  song: SongWithVersions;
  preferredKey: string | undefined;
  isAdmin: boolean;
  isExpanded: boolean;
  onToggle: () => void;
  onKeyChange: (value: string) => void;
  prefersReduced: boolean;
}) {
  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isExpanded}
        aria-controls={isExpanded ? `song-panel-${song.id}` : undefined}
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
            <p className="truncate text-[15px] font-medium">{song.title}</p>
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
                        backgroundColor: tag.color ?? "var(--primary)",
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
          initial={prefersReduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
          animate={
            prefersReduced ? { opacity: 1 } : { height: "auto", opacity: 1 }
          }
          transition={TRANSITION_BASE}
          className="overflow-hidden"
        >
          <div className="space-y-3 pb-4">
            <div className="space-y-1 rounded-xl border border-border bg-secondary/40 p-2">
              {song.versions.length === 0 ? (
                <p className="px-2 py-2 text-xs text-muted-foreground">
                  Nenhuma versão registada.
                </p>
              ) : (
                song.versions.map((version, versionIndex) => (
                  <div
                    key={version.id}
                    className="flex items-start justify-between gap-3 rounded-lg px-2 py-1.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium">
                        {version.label ??
                          (versionIndex === 0 ? "Original" : "Versão")}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {version.performer ?? song.mainArtist}
                        {version.musicalKey
                          ? ` · Tom ${version.musicalKey}`
                          : ""}
                      </p>
                      {version.chordsUrl ? (
                        <a
                          href={version.chordsUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-11 items-center gap-1 text-xs font-medium text-primary hover:underline"
                        >
                          Cifra{version.chordsVerified ? " · verificada" : ""}
                        </a>
                      ) : null}
                      {parseMediaUrl(version.url) ? (
                        <MediaPreviewButton
                          url={version.url}
                          title={`${song.title} · ${version.label ?? "Original"}`}
                        />
                      ) : (
                        <a
                          href={version.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-11 items-center gap-1 text-xs font-medium text-primary hover:underline"
                        >
                          Ouvir
                          <ExternalLink
                            className="size-3.5"
                            aria-hidden="true"
                          />
                        </a>
                      )}
                    </div>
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
                <SelectMenu
                  id={`key-${song.id}`}
                  value={preferredKey ?? ""}
                  onValueChange={onKeyChange}
                  ariaLabel={`Tom preferido: ${preferredKey || "Sem preferência"} — ${song.title}`}
                  options={[
                    { value: "", label: "Sem preferência" },
                    ...MUSICAL_KEYS.map((key) => ({ value: key, label: key })),
                  ]}
                  className="w-40 font-mono"
                />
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
  const [openBanks, setOpenBanks] = useState<Record<BankKey, boolean>>({
    official: true,
    external: false,
  });
  const [query, setQuery] = useState("");
  const [pages, setPages] = useState<Record<BankKey, number>>({
    official: 1,
    external: 1,
  });
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [preferredKeys, setPreferredKeys] = useState(initialPreferredKeys);
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [keyFilter, setKeyFilter] = useState("");
  const [lastSungFilter, setLastSungFilter] = useState<
    "all" | "never" | "30d" | "90d" | "year"
  >("all");
  const [sortBy, setSortBy] = useState<
    "title_asc" | "title_desc" | "last_sung_desc" | "last_sung_asc"
  >("title_asc");
  const prefersReduced = Boolean(useReducedMotion());

  const debouncedQuery = useDebouncedValue(query);
  const normalizedQuery = debouncedQuery.trim();
  const advancedFilterCount =
    selectedTagIds.length +
    (keyFilter ? 1 : 0) +
    (lastSungFilter !== "all" ? 1 : 0) +
    (sortBy !== "title_asc" ? 1 : 0);
  const filterActive = normalizedQuery.length > 0 || advancedFilterCount > 0;

  const bankSongs: Record<BankKey, SongWithVersions[]> = {
    official: officialSongs,
    external: externalSongs,
  };

  const officialIndex = useMemo(
    () => (normalizedQuery ? createSongsSearchIndex(officialSongs) : null),
    [officialSongs, normalizedQuery],
  );
  const externalIndex = useMemo(
    () => (normalizedQuery ? createSongsSearchIndex(externalSongs) : null),
    [externalSongs, normalizedQuery],
  );

  function filterBank(
    songs: SongWithVersions[],
    index: ReturnType<typeof createSongsSearchIndex> | null,
  ): SongWithVersions[] {
    const searchIds =
      normalizedQuery && index
        ? new Set(searchSongIds(index, normalizedQuery))
        : null;
    const today = new Date();
    const daysAgo = (days: number) => {
      const date = new Date(today);
      date.setDate(date.getDate() - days);
      return date.toISOString().slice(0, 10);
    };
    const filtered = songs.filter((song) => {
      if (searchIds && !searchIds.has(song.id)) return false;
      if (selectedTagIds.length > 0) {
        const songTagIds = new Set((song.tags ?? []).map((tag) => tag.id));
        if (!selectedTagIds.every((tagId) => songTagIds.has(tagId)))
          return false;
      }
      if (keyFilter) {
        const songKey =
          preferredKeys[song.id] ??
          song.originalKey ??
          song.versions.find((version) => version.musicalKey)?.musicalKey ??
          "";
        if (songKey !== keyFilter) return false;
      }
      if (lastSungFilter === "never" && song.lastSung) return false;
      if (
        lastSungFilter === "30d" &&
        (!song.lastSung || song.lastSung.date < daysAgo(30))
      )
        return false;
      if (
        lastSungFilter === "90d" &&
        (!song.lastSung || song.lastSung.date < daysAgo(90))
      )
        return false;
      if (
        lastSungFilter === "year" &&
        (!song.lastSung || song.lastSung.date < daysAgo(365))
      )
        return false;
      return true;
    });
    return [...filtered].sort((left, right) => {
      if (sortBy === "title_desc")
        return right.title.localeCompare(left.title, "pt");
      if (sortBy === "last_sung_desc" || sortBy === "last_sung_asc") {
        if (!left.lastSung && !right.lastSung)
          return left.title.localeCompare(right.title, "pt");
        if (!left.lastSung) return 1;
        if (!right.lastSung) return -1;
        const diff = left.lastSung.date.localeCompare(right.lastSung.date);
        return sortBy === "last_sung_desc" ? -diff : diff;
      }
      return left.title.localeCompare(right.title, "pt");
    });
  }

  const filteredByBank: Record<BankKey, SongWithVersions[]> = {
    official: filterBank(officialSongs, officialIndex),
    external: filterBank(externalSongs, externalIndex),
  };
  const totalFiltered =
    filteredByBank.official.length + filteredByBank.external.length;

  function resetNavigation() {
    setPages({ official: 1, external: 1 });
    setExpandedId(null);
  }

  function toggleBank(bank: BankKey) {
    setOpenBanks((current) => ({ ...current, [bank]: !current[bank] }));
  }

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

  function renderBank(bank: BankKey) {
    const copy = BANK_COPY[bank];
    const allSongs = bankSongs[bank];
    const filteredSongs = filteredByBank[bank];
    const result = paginate(filteredSongs, pages[bank], 20);
    const open = openBanks[bank];
    const panelId = `repertoire-${bank}-panel`;
    const headingId = `repertoire-${bank}-heading`;
    const emptyBank = allSongs.length === 0;

    return (
      <section
        key={bank}
        aria-labelledby={headingId}
        className="surface overflow-hidden"
      >
        <h2 id={headingId} className="text-[15px] font-semibold">
          <button
            type="button"
            onClick={() => toggleBank(bank)}
            aria-expanded={open}
            aria-controls={panelId}
            className="flex w-full items-start justify-between gap-4 px-4 py-4 text-left transition-colors hover:bg-secondary/30 sm:px-5"
          >
            <span className="flex min-w-0 items-start gap-3">
              <span
                className={cn(
                  "inline-flex size-10 shrink-0 items-center justify-center rounded-xl",
                  copy.iconClassName,
                )}
                aria-hidden="true"
              >
                {copy.icon}
              </span>
              <span className="min-w-0">
                <span className="flex flex-wrap items-center gap-2">
                  <span>{copy.title}</span>
                  <span className="chip font-mono text-[10px] tabular-nums">
                    {songCountLabel(filteredSongs.length, allSongs.length)}
                  </span>
                </span>
                <span className="mt-1 block max-w-prose text-xs leading-relaxed font-normal text-muted-foreground">
                  {copy.description}
                </span>
              </span>
            </span>
            <span
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground"
              aria-hidden="true"
            >
              <ChevronDown
                className={cn(
                  "size-4 transition-transform duration-200",
                  open && "rotate-180",
                )}
              />
            </span>
          </button>
        </h2>
        <AnimatePresence initial={false}>
          {open ? (
            <motion.div
              key="panel"
              id={panelId}
              initial={
                prefersReduced ? { opacity: 0 } : { height: 0, opacity: 0 }
              }
              animate={
                prefersReduced ? { opacity: 1 } : { height: "auto", opacity: 1 }
              }
              exit={prefersReduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
              transition={TRANSITION_BASE}
              className="overflow-hidden border-t border-border"
            >
              <div className="bg-background/30 px-4 py-3 sm:px-5">
                {filteredSongs.length === 0 ? (
                  <EmptyState
                    icon={Search}
                    title={
                      emptyBank
                        ? `Ainda sem músicas em ${copy.title}`
                        : "Nenhuma música encontrada neste banco"
                    }
                    description={
                      emptyBank
                        ? bank === "official"
                          ? "Adicione as músicas aprovadas da organização para começarem a aparecer nas escalas."
                          : "As músicas usadas pontualmente fora do repertório oficial aparecem aqui."
                        : filterActive
                          ? "Tente outro termo ou ajuste as tags. Os dois bancos são filtrados ao mesmo tempo."
                          : "Expanda o outro banco ou limpe os filtros."
                    }
                    action={
                      emptyBank && isAdmin ? (
                        <Link
                          href="/repertorio/nova"
                          prefetch
                          className="btn btn-secondary btn-sm"
                        >
                          <Plus className="size-3.5" aria-hidden="true" />
                          Adicionar música
                        </Link>
                      ) : undefined
                    }
                    className="border-0 bg-transparent"
                  />
                ) : (
                  <div>
                    <motion.div
                      key={`${bank}-${debouncedQuery}-${selectedTagIds.join(",")}-${result.page}`}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={TRANSITION_BASE}
                      className="divide-y divide-border"
                    >
                      {result.items.map((song) => (
                        <SongItem
                          key={song.id}
                          song={song}
                          preferredKey={preferredKeys[song.id]}
                          isAdmin={isAdmin}
                          isExpanded={expandedId === song.id}
                          onToggle={() =>
                            setExpandedId(
                              expandedId === song.id ? null : song.id,
                            )
                          }
                          onKeyChange={(value) =>
                            void handleKeyChange(song.id, value)
                          }
                          prefersReduced={prefersReduced}
                        />
                      ))}
                    </motion.div>
                    {result.totalPages > 1 ? (
                      <div className="pt-3">
                        <Pagination
                          page={result.page}
                          totalPages={result.totalPages}
                          totalItems={result.totalItems}
                          itemLabel="músicas"
                          onPrevious={() => {
                            setPages((current) => ({
                              ...current,
                              [bank]: result.page - 1,
                            }));
                            setExpandedId(null);
                          }}
                          onNext={() => {
                            setPages((current) => ({
                              ...current,
                              [bank]: result.page + 1,
                            }));
                            setExpandedId(null);
                          }}
                        />
                      </div>
                    ) : null}
                  </div>
                )}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Repertório"
        description="Consulte o repertório oficial e as músicas externas, com versões, tons, cifras e última utilização."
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
              <Link
                href="/repertorio/importar"
                prefetch
                className="btn btn-secondary btn-sm"
              >
                <Upload className="size-3.5" aria-hidden="true" />
                Importar
              </Link>
              <Link
                href="/repertorio/nova"
                prefetch
                className="btn btn-primary btn-sm"
              >
                <Plus className="size-4" aria-hidden="true" />
                Adicionar
              </Link>
            </>
          ) : undefined
        }
      />

      <div className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row">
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
                resetNavigation();
              }}
              placeholder="Buscar título, artista, versão ou tag..."
              aria-label="Buscar músicas"
              enterKeyHint="search"
              autoComplete="off"
              maxLength={160}
              className="h-11 w-full rounded-full border border-input bg-background pr-4 pl-10 text-sm placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
            />
          </div>
          <button
            type="button"
            onClick={() => setFiltersOpen((open) => !open)}
            aria-expanded={filtersOpen}
            aria-controls="repertoire-filters"
            className={cn(
              "btn btn-secondary btn-sm h-11 shrink-0 rounded-full",
              advancedFilterCount > 0 &&
                "border-primary/40 bg-accent text-accent-foreground",
            )}
          >
            <SlidersHorizontal className="size-3.5" aria-hidden="true" />
            Filtros
            {advancedFilterCount > 0 ? (
              <span className="inline-flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
                {advancedFilterCount}
              </span>
            ) : null}
            <ChevronDown
              className={cn(
                "size-3.5 transition-transform",
                filtersOpen && "rotate-180",
              )}
              aria-hidden="true"
            />
          </button>
        </div>

        {filtersOpen ? (
          <div id="repertoire-filters" className="surface space-y-4 p-4 sm:p-5">
            {allTags.length > 0 ? (
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">
                  Tags
                </p>
                <div
                  className="flex flex-wrap gap-2"
                  role="group"
                  aria-label="Filtrar por tags"
                >
                  {allTags.map((tag) => {
                    const active = selectedTagIds.includes(tag.id);
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          resetNavigation();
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
                          style={{
                            backgroundColor: tag.color ?? "var(--primary)",
                          }}
                          aria-hidden="true"
                        />
                        {tag.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="repertoire-key-filter"
                  className="text-xs font-medium"
                >
                  Tom
                </label>
                <SelectMenu
                  id="repertoire-key-filter"
                  value={keyFilter}
                  onValueChange={(value) => {
                    setKeyFilter(value);
                    resetNavigation();
                  }}
                  ariaLabel={`Filtrar por tom: ${keyFilter || "Qualquer tom"}`}
                  options={[
                    { value: "", label: "Qualquer tom" },
                    ...MUSICAL_KEYS.map((key) => ({ value: key, label: key })),
                  ]}
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="repertoire-last-sung-filter"
                  className="text-xs font-medium"
                >
                  Última vez cantada
                </label>
                <SelectMenu
                  id="repertoire-last-sung-filter"
                  value={lastSungFilter}
                  onValueChange={(value) => {
                    setLastSungFilter(value as typeof lastSungFilter);
                    resetNavigation();
                  }}
                  ariaLabel={`Filtrar por última vez cantada: ${
                    {
                      all: "Qualquer data",
                      never: "Nunca cantada",
                      "30d": "Últimos 30 dias",
                      "90d": "Últimos 90 dias",
                      year: "Último ano",
                    }[lastSungFilter]
                  }`}
                  options={[
                    { value: "all", label: "Qualquer data" },
                    { value: "never", label: "Nunca cantada" },
                    { value: "30d", label: "Últimos 30 dias" },
                    { value: "90d", label: "Últimos 90 dias" },
                    { value: "year", label: "Último ano" },
                  ]}
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="repertoire-sort"
                  className="text-xs font-medium"
                >
                  Ordenar por
                </label>
                <SelectMenu
                  id="repertoire-sort"
                  value={sortBy}
                  onValueChange={(value) => {
                    setSortBy(value as typeof sortBy);
                    resetNavigation();
                  }}
                  ariaLabel={`Ordenar por: ${
                    {
                      title_asc: "Título (A–Z)",
                      title_desc: "Título (Z–A)",
                      last_sung_desc: "Cantada mais recentemente",
                      last_sung_asc: "Cantada há mais tempo",
                    }[sortBy]
                  }`}
                  options={[
                    { value: "title_asc", label: "Título (A–Z)" },
                    { value: "title_desc", label: "Título (Z–A)" },
                    {
                      value: "last_sung_desc",
                      label: "Cantada mais recentemente",
                    },
                    { value: "last_sung_asc", label: "Cantada há mais tempo" },
                  ]}
                />
              </div>
            </div>
            {filterActive ? (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setSelectedTagIds([]);
                    setKeyFilter("");
                    setLastSungFilter("all");
                    setSortBy("title_asc");
                    resetNavigation();
                  }}
                  className="text-xs font-medium text-primary underline underline-offset-4"
                >
                  Limpar filtros
                </button>
              </div>
            ) : null}
          </div>
        ) : null}

        {filterActive && !filtersOpen ? (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSelectedTagIds([]);
                setKeyFilter("");
                setLastSungFilter("all");
                setSortBy("title_asc");
                resetNavigation();
              }}
              className="text-xs font-medium text-primary underline underline-offset-4"
            >
              Limpar filtros
            </button>
          </div>
        ) : null}

        <p role="status" aria-live="polite" className="sr-only">
          {totalFiltered === 0
            ? "Nenhuma música encontrada."
            : `${totalFiltered} ${
                totalFiltered === 1
                  ? "música encontrada"
                  : "músicas encontradas"
              } nos dois bancos.`}
        </p>
      </div>

      <div className="space-y-4">
        {renderBank("official")}
        {renderBank("external")}
      </div>
    </div>
  );
}
