"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { formatEventDate } from "@/lib/events/policy";
import type { EventDetail } from "@/lib/events/types";
import { useDebouncedValue } from "@/lib/search/use-debounced-value";

export function HistoryList({ events }: { events: EventDetail[] }) {
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query);
  const normalizedQuery = debouncedQuery.trim().toLowerCase();

  const filtered = events.filter((event) => {
    if (!normalizedQuery) return true;
    if (event.name.toLowerCase().includes(normalizedQuery)) return true;
    return event.songs.some(
      (item) =>
        item.title.toLowerCase().includes(normalizedQuery) ||
        item.mainArtist.toLowerCase().includes(normalizedQuery) ||
        item.versionLabel?.toLowerCase().includes(normalizedQuery) ||
        item.versionPerformer?.toLowerCase().includes(normalizedQuery),
    );
  });

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-border space-y-1">
        <h1 className="text-2xl font-semibold tracking-[-0.03em]">
          Histórico de eventos
        </h1>
        <p className="text-sm text-muted-foreground">
          Eventos finalizados com snapshots preservados do setlist.
        </p>
      </div>

      <div className="relative">
        <Search
          className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          maxLength={160}
          placeholder="Filtrar histórico por evento ou música..."
          aria-label="Filtrar histórico de eventos"
          className="w-full h-11 pl-10 pr-4 rounded-full border border-input bg-background text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      {filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground py-6">
          Nenhum evento encontrado no histórico.
        </p>
      ) : (
        <div className="space-y-8">
          {filtered.map((event) => (
            <article key={event.id} className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold tracking-tight">
                    {event.name}
                  </h2>
                  <p className="text-xs text-muted-foreground font-mono tabular-nums mt-0.5">
                    {formatEventDate(event.eventDate)}
                    {event.startTime ? ` · ${event.startTime}` : ""}
                    {event.responsibleName
                      ? ` · Resp. ${event.responsibleName}`
                      : ""}
                  </p>
                </div>
                <span className="text-[11px] font-mono text-muted-foreground">
                  Snapshot imutável
                </span>
              </div>

              {event.ministers.length > 0 ? (
                <p className="text-xs text-muted-foreground">
                  {event.ministers
                    .map(
                      (minister) =>
                        `${minister.name} (${minister.assignment})`,
                    )
                    .join(" · ")}
                </p>
              ) : null}

              <div className="divide-y divide-border border-t border-b border-border">
                {event.songs.length === 0 ? (
                  <p className="py-3 text-xs text-muted-foreground">
                    Sem músicas no setlist.
                  </p>
                ) : (
                  event.songs.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 py-2.5"
                    >
                      <div className="flex items-baseline gap-3 min-w-0">
                        <span className="font-mono text-xs text-muted-foreground w-10 shrink-0 tabular-nums">
                          {item.category === "numbered"
                            ? (item.position ?? "-")
                            : item.category === "offering"
                              ? "Of"
                              : item.category === "communion"
                                ? "Ceia"
                                : "Pós"}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">
                            {item.title}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">
                            {item.mainArtist}
                            {item.versionLabel ? ` · ${item.versionLabel}` : ""}
                            {item.versionPerformer
                              ? ` · ${item.versionPerformer}`
                              : ""}
                            {item.songBank === "external" ? " · Externa" : ""}
                          </p>
                        </div>
                      </div>
                      <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-mono font-semibold tabular-nums shrink-0">
                        {item.musicalKey ?? "-"}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
