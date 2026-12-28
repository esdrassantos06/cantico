"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink, Music2 } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { getOfflineUserId, loadOfflineSnapshot } from "@/lib/offline/db";
import type { OfflineSnapshot } from "@/lib/offline/types";

function SongList({
  title,
  songs,
  preferredKeys,
}: {
  title: string;
  songs: OfflineSnapshot["officialSongs"];
  preferredKeys: Record<string, string>;
}) {
  return (
    <section aria-label={title} className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="section-title flex items-center gap-2">
          <Music2 className="size-4 text-primary" aria-hidden="true" />
          {title}
        </h2>
        <span className="chip font-mono tabular-nums">{songs.length}</span>
      </div>
      {songs.length === 0 ? (
        <div className="surface px-4 py-6 text-center">
          <p className="text-sm text-muted-foreground">
            Nenhuma música sincronizada neste banco.
          </p>
        </div>
      ) : (
        <div className="surface divide-y divide-border overflow-hidden">
          {songs.map((song) => (
            <article key={song.id} className="space-y-2 px-4 py-3.5 sm:px-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-sm font-medium">{song.title}</h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {song.mainArtist}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {(preferredKeys[song.id] ?? song.originalKey) ? (
                    <span className="rounded-full bg-accent px-2.5 py-1 font-mono text-xs font-semibold text-accent-foreground">
                      {preferredKeys[song.id] ?? song.originalKey}
                    </span>
                  ) : null}
                  {song.bpm ? (
                    <span className="chip font-mono">{song.bpm} BPM</span>
                  ) : null}
                </div>
              </div>
              {song.versions.length > 0 ? (
                <ul className="space-y-1">
                  {song.versions.map((version) => (
                    <li key={version.id}>
                      <a
                        href={version.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-primary underline-offset-4 hover:underline"
                      >
                        {version.label ?? version.performer ?? "Ouvir versão"}
                        <ExternalLink
                          className="size-3"
                          aria-hidden="true"
                        />
                      </a>
                    </li>
                  ))}
                </ul>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default function OfflineRepertoirePage() {
  const [snapshot, setSnapshot] = useState<OfflineSnapshot | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const userId = getOfflineUserId();
    const loadingPromise = userId
      ? loadOfflineSnapshot(userId)
      : Promise.resolve(null);
    void loadingPromise
      .then((result) => {
        if (active) setSnapshot(result);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-3xl px-5 py-10 text-sm text-muted-foreground">
        A carregar dados offline...
      </main>
    );
  }

  if (!snapshot) {
    return (
      <main className="mx-auto w-full max-w-3xl space-y-6 px-5 py-10">
        <EmptyState
          icon={Music2}
          titleAs="h1"
          title="Sem repertório offline"
          description="Abra a aplicação com ligação para sincronizar o repertório deste dispositivo."
          action={
            <Link href="/offline" className="btn btn-outline btn-sm">
              Voltar
            </Link>
          }
        />
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-3xl space-y-8 px-5 py-8 sm:px-8">
      <PageHeader
        back={{ href: "/offline", label: "Offline" }}
        title="Repertório offline"
        description={`Dados sincronizados em ${new Date(snapshot.syncedAt).toLocaleString("pt-PT")} · ${snapshot.organizationName}. Podem estar desatualizados.`}
      />
      <SongList
        title="Repertório Oficial"
        songs={snapshot.officialSongs}
        preferredKeys={snapshot.preferredKeys}
      />
      <SongList
        title="Músicas Externas"
        songs={snapshot.externalSongs}
        preferredKeys={snapshot.preferredKeys}
      />
    </main>
  );
}
