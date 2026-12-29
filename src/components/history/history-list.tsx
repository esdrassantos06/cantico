"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ChevronRight, History, Search } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { groupEventsByMonth } from "@/lib/events/calendar";
import { formatEventDate, MEETING_TYPE_LABELS } from "@/lib/events/policy";
import type { EventDetail } from "@/lib/events/types";
import { TRANSITION_BASE } from "@/lib/motion";
import { paginate } from "@/lib/pagination";
import { useDebouncedValue } from "@/lib/search/use-debounced-value";
import { SongBpmBadge } from "@/components/ui/song-bpm-badge";

const PAGE_SIZE = 10;

export type HistoryCategory = "events" | "meetings" | "rehearsals";

export const HISTORY_CATEGORY_LABELS: Record<HistoryCategory, string> = {
  events: "Eventos",
  meetings: "Reuniões",
  rehearsals: "Ensaios",
};

const CATEGORY_ORDER: HistoryCategory[] = ["events", "meetings", "rehearsals"];

const CATEGORY_NOUNS: Record<HistoryCategory, [string, string]> = {
  events: ["evento", "eventos"],
  meetings: ["reunião", "reuniões"],
  rehearsals: ["ensaio", "ensaios"],
};

const CATEGORY_EMPTY: Record<
  HistoryCategory,
  { title: string; description: string }
> = {
  events: {
    title: "Ainda sem eventos finalizados",
    description:
      "Quando um evento for finalizado, o setlist fica guardado aqui.",
  },
  meetings: {
    title: "Ainda sem reuniões finalizadas",
    description:
      "Quando uma reunião for finalizada, o setlist fica guardado aqui.",
  },
  rehearsals: {
    title: "Ainda sem ensaios finalizados",
    description:
      "Quando um ensaio técnico for finalizado, o setlist fica guardado aqui.",
  },
};

export function historyCategoriesForEvent(
  event: EventDetail,
): HistoryCategory[] {
  if (event.eventType !== "meeting") return ["events"];
  const categories: HistoryCategory[] = [];
  const hasMeeting =
    event.meetingTypes.includes("monthly_meeting") ||
    event.meetingTypes.includes("extraordinary_meeting");
  if (hasMeeting || event.meetingTypes.length === 0) {
    categories.push("meetings");
  }
  if (event.meetingTypes.includes("technical_rehearsal")) {
    categories.push("rehearsals");
  }
  return categories;
}

function eventBelongsToCategory(
  event: EventDetail,
  category: HistoryCategory,
): boolean {
  return historyCategoriesForEvent(event).includes(category);
}

function initialCategory(events: EventDetail[]): HistoryCategory {
  for (const category of CATEGORY_ORDER) {
    if (events.some((event) => eventBelongsToCategory(event, category))) {
      return category;
    }
  }
  return "events";
}

export function HistoryList({ events }: { events: EventDetail[] }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [category, setCategory] = useState<HistoryCategory>(() =>
    initialCategory(events),
  );
  const debouncedQuery = useDebouncedValue(query);
  const normalizedQuery = debouncedQuery.trim().toLowerCase();

  const searched = useMemo(
    () =>
      events.filter((event) => {
        if (!normalizedQuery) return true;
        if (event.name.toLowerCase().includes(normalizedQuery)) return true;
        return event.songs.some(
          (item) =>
            item.title.toLowerCase().includes(normalizedQuery) ||
            item.mainArtist.toLowerCase().includes(normalizedQuery) ||
            item.versionLabel?.toLowerCase().includes(normalizedQuery) ||
            item.versionPerformer?.toLowerCase().includes(normalizedQuery),
        );
      }),
    [events, normalizedQuery],
  );
  const categoryCounts = useMemo(
    () =>
      CATEGORY_ORDER.reduce<Record<HistoryCategory, number>>(
        (counts, item) => {
          counts[item] = searched.filter((event) =>
            eventBelongsToCategory(event, item),
          ).length;
          return counts;
        },
        { events: 0, meetings: 0, rehearsals: 0 },
      ),
    [searched],
  );
  const filtered = useMemo(
    () => searched.filter((event) => eventBelongsToCategory(event, category)),
    [searched, category],
  );
  const result = useMemo(
    () => paginate(filtered, page, PAGE_SIZE),
    [filtered, page],
  );
  const monthGroups = useMemo(
    () => groupEventsByMonth(result.items),
    [result.items],
  );
  const categoryLabel = HISTORY_CATEGORY_LABELS[category];
  const categoryNouns = CATEGORY_NOUNS[category];
  const categoryEmpty = CATEGORY_EMPTY[category];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Histórico de eventos"
        description="Consulte eventos finalizados e o setlist exatamente como ficou em cada culto."
      />

      <SegmentedTabs
        idBase="history-category"
        ariaLabel="Separar histórico por tipo"
        layoutId="history-category-pill"
        value={category}
        onValueChange={(nextCategory) => {
          setCategory(nextCategory as HistoryCategory);
          setPage(1);
        }}
        items={CATEGORY_ORDER.map((item) => ({
          value: item,
          label: `${HISTORY_CATEGORY_LABELS[item]} · ${categoryCounts[item]}`,
        }))}
        className="grid w-full grid-cols-3 gap-1 rounded-xl bg-secondary p-1"
      />

      <div className="relative">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(1);
          }}
          maxLength={160}
          placeholder="Pesquisar por evento ou música..."
          aria-label="Pesquisar no histórico de eventos"
          enterKeyHint="search"
          autoComplete="off"
          className="h-11 w-full rounded-full border border-input bg-background pr-4 pl-10 text-sm placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        />
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {filtered.length === 0
          ? `Nenhum resultado em ${categoryLabel.toLowerCase()}.`
          : `${filtered.length} ${
              filtered.length === 1 ? "resultado" : "resultados"
            } em ${categoryLabel.toLowerCase()}.`}
      </p>

      {filtered.length === 0 ? (
        <EmptyState
          icon={History}
          title={
            events.length === 0
              ? "Ainda sem eventos finalizados"
              : normalizedQuery
                ? "Nenhum resultado nesta categoria"
                : categoryEmpty.title
          }
          description={
            events.length === 0
              ? "Quando um evento for finalizado, o setlist fica guardado aqui."
              : normalizedQuery
                ? "Tente outro termo ou escolha outra categoria para ver os restantes eventos."
                : categoryEmpty.description
          }
        />
      ) : (
        <motion.div
          key={`${category}-${normalizedQuery}-${result.page}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={TRANSITION_BASE}
          className="space-y-4"
        >
          {monthGroups.map((group) => (
            <section
              key={group.month}
              aria-label={group.label}
              className="space-y-3"
            >
              <div className="flex items-baseline justify-between gap-3 px-1">
                <h2 className="text-sm font-semibold tracking-tight capitalize">
                  {group.label}
                </h2>
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {group.events.length}{" "}
                  {group.events.length === 1
                    ? categoryNouns[0]
                    : categoryNouns[1]}
                </span>
              </div>
              <div className="space-y-4">
                {group.events.map((event) => (
                  <article
                    key={event.id}
                    aria-labelledby={`history-event-${event.id}`}
                    className="surface relative space-y-4 p-4 transition-colors hover:border-primary/40 sm:p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 space-y-1">
                        <h3
                          id={`history-event-${event.id}`}
                          className="text-base font-semibold tracking-[-0.01em]"
                        >
                          <Link
                            href={`/historico/${event.id}`}
                            prefetch
                            className="rounded-md after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
                          >
                            {event.name}
                          </Link>
                        </h3>
                        <p className="font-mono text-xs text-muted-foreground tabular-nums">
                          {formatEventDate(event.eventDate)}
                          {event.startTime ? ` · ${event.startTime}` : ""}
                          {event.responsibleName
                            ? ` · Resp. ${event.responsibleName}`
                            : ""}
                        </p>
                        {event.meetingTypes.length > 0 ? (
                          <p className="text-xs text-muted-foreground">
                            {event.meetingTypes
                              .map((type) => MEETING_TYPE_LABELS[type])
                              .join(" · ")}
                          </p>
                        ) : null}
                      </div>
                      <span className="chip shrink-0 font-mono text-[11px]">
                        Snapshot imutável
                      </span>
                    </div>

                    {event.ministers.length > 0 ? (
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {event.ministers
                          .map(
                            (minister) =>
                              `${minister.name} (${minister.assignment})`,
                          )
                          .join(" · ")}
                      </p>
                    ) : null}

                    <div className="divide-y divide-border rounded-xl border border-border/80 bg-background/60 px-3 sm:px-4">
                      {event.songs.length === 0 ? (
                        <p className="py-4 text-xs text-muted-foreground">
                          Sem músicas no setlist.
                        </p>
                      ) : (
                        event.songs.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-3 py-3"
                          >
                            <div className="flex min-w-0 items-baseline gap-3">
                              <span className="w-9 shrink-0 font-mono text-[11px] font-medium text-muted-foreground tabular-nums">
                                {item.category === "numbered"
                                  ? (item.position ?? "-")
                                  : item.category === "offering"
                                    ? "Of"
                                    : item.category === "communion"
                                      ? "Ceia"
                                      : "Pós"}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium">
                                  {item.title}
                                </p>
                                <p className="truncate text-xs text-muted-foreground">
                                  {item.mainArtist}
                                  {item.versionLabel
                                    ? ` · ${item.versionLabel}`
                                    : ""}
                                  {item.versionPerformer
                                    ? ` · ${item.versionPerformer}`
                                    : ""}
                                  {item.songBank === "external"
                                    ? " · Externa"
                                    : ""}
                                </p>
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <span className="inline-flex items-center justify-center rounded-full bg-accent px-2.5 py-1 font-mono text-xs font-semibold text-accent-foreground tabular-nums">
                                {item.musicalKey ?? "-"}
                              </span>
                              <SongBpmBadge bpm={item.bpm} />
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-border pt-3 text-xs font-medium text-primary">
                      Ver detalhes
                      <ChevronRight className="size-3.5" aria-hidden="true" />
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
          <Pagination
            page={result.page}
            totalPages={result.totalPages}
            totalItems={result.totalItems}
            itemLabel={categoryNouns[1]}
            onPrevious={() => setPage(result.page - 1)}
            onNext={() => setPage(result.page + 1)}
          />
        </motion.div>
      )}
    </div>
  );
}
