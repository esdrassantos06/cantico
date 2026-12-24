"use client";

import { useState } from "react";
import { ChevronDown, ExternalLink, Plus, Search } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { cn } from "@/lib/utils";

const SONGS_MOCK = [
  {
    id: "s-1",
    bank: "official",
    title: "A Casa É Sua",
    mainArtist: "Casa Worship",
    myKey: "G",
    versions: [
      {
        id: "v-1",
        label: "Gravação Original (Ao Vivo)",
        performer: "Casa Worship",
        url: "https://youtube.com",
      },
      {
        id: "v-2",
        label: "Versão Acústica",
        performer: "Julliany Souza",
        url: "https://youtube.com",
      },
    ],
  },
  {
    id: "s-2",
    bank: "official",
    title: "Bondade de Deus",
    mainArtist: "Isaías Saad",
    myKey: "Ab",
    versions: [
      {
        id: "v-3",
        label: "Em Português (Estúdio)",
        performer: "Isaías Saad",
        url: "https://youtube.com",
      },
    ],
  },
  {
    id: "s-3",
    bank: "external",
    title: "Ruja o Leão",
    mainArtist: "Fhop Music",
    myKey: "F#",
    versions: [
      {
        id: "v-4",
        label: "Ao Vivo em Florianópolis",
        performer: "Fhop Music",
        url: "https://youtube.com",
      },
    ],
  },
] as const;

export default function RepertoirePage() {
  const [bank, setBank] = useState<"official" | "external">("official");
  const [query, setQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>("s-1");

  const filtered = SONGS_MOCK.filter(
    (song) =>
      song.bank === bank &&
      (song.title.toLowerCase().includes(query.toLowerCase()) ||
        song.mainArtist.toLowerCase().includes(query.toLowerCase())),
  );

  return (
    <AppShell>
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
          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-full bg-foreground text-background px-4 text-xs font-medium min-h-11 hover:opacity-90 transition-opacity shrink-0"
          >
            <Plus className="size-4" aria-hidden="true" />
            Adicionar
          </button>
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
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar título, artista ou intérprete..."
              aria-label="Buscar músicas"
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
                        {song.myKey}
                      </span>
                      <ChevronDown
                        className={cn(
                          "size-4 text-muted-foreground transition-transform",
                          isExpanded && "rotate-180",
                        )}
                        aria-hidden="true"
                      />
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="pl-4 pb-3 space-y-2 border-l border-border ml-1.5">
                      {song.versions.map((ver) => (
                        <div
                          key={ver.id}
                          className="flex items-center justify-between gap-3 py-1.5"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-medium truncate">
                              {ver.label}
                            </p>
                            <p className="text-xs text-muted-foreground truncate">
                              {ver.performer}
                            </p>
                          </div>
                          <a
                            href={ver.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline py-2 px-2 shrink-0"
                          >
                            Ouvir
                            <ExternalLink className="size-3.5" aria-hidden="true" />
                          </a>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </AppShell>
  );
}
