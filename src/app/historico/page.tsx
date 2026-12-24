"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";

const HISTORY_EVENTS = [
  {
    id: "hist-1",
    name: "Culto de Celebração",
    date: "21/12/2026",
    time: "19:00",
    leader: "Mariana Costa",
    ministers: "Ana Paula (Vocal) · Lucas Ferreira (Bateria) · Pedro Silva (Baixo)",
    songs: [
      { pos: "1", title: "Santo Pra Sempre", version: "Gabriel Guedes", key: "G", origin: "Oficial" },
      { pos: "2", title: "És Tudo", version: "Morada", key: "E", origin: "Oficial" },
      { pos: "Of", title: "Gratidão", version: "Drops INA", key: "C", origin: "Externa" },
    ],
  },
  {
    id: "hist-2",
    name: "Culto de Ensino",
    date: "17/12/2026",
    time: "20:00",
    leader: "Lucas Ferreira",
    ministers: "Rafael Mendes (Violão) · Mariana Costa (Teclado)",
    songs: [
      { pos: "1", title: "Bondade de Deus", version: "Isaías Saad", key: "Ab", origin: "Oficial" },
      { pos: "Ceia", title: "Corpo e Sangue", version: "Arranjo Local", key: "D", origin: "Oficial" },
    ],
  },
] as const;

export default function HistoryPage() {
  const [query, setQuery] = useState("");

  const filtered = HISTORY_EVENTS.filter(
    (ev) =>
      ev.name.toLowerCase().includes(query.toLowerCase()) ||
      ev.songs.some((s) => s.title.toLowerCase().includes(query.toLowerCase())),
  );

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="pb-4 border-b border-border space-y-1">
          <h1 className="text-2xl font-semibold tracking-[-0.03em]">
            Histórico de eventos
          </h1>
          <p className="text-sm text-muted-foreground">
            Todos os membros registrados podem consultar eventos realizados com
            snapshots preservados.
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
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrar histórico por evento ou música..."
            aria-label="Filtrar histórico de eventos"
            maxLength={160}
            className="w-full h-11 pl-10 pr-4 rounded-full border border-input bg-background text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        <div className="space-y-8">
          {filtered.map((event) => (
            <article key={event.id} className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold tracking-tight">
                    {event.name}
                  </h2>
                  <p className="text-xs text-muted-foreground font-mono tabular-nums mt-0.5">
                    {event.date} · {event.time} · Resp. {event.leader}
                  </p>
                </div>
                <span className="text-[11px] font-mono text-muted-foreground">
                  Snapshot imutável
                </span>
              </div>

              <p className="text-xs text-muted-foreground">{event.ministers}</p>

              <div className="divide-y divide-border border-t border-b border-border">
                {event.songs.map((song) => (
                  <div
                    key={`${event.id}-${song.pos}-${song.title}`}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <div className="flex items-baseline gap-3 min-w-0">
                      <span className="font-mono text-xs text-muted-foreground w-9 shrink-0 tabular-nums">
                        {song.pos}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">
                          {song.title}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {song.version} · {song.origin}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-mono font-semibold tabular-nums shrink-0">
                      {song.key}
                    </span>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
