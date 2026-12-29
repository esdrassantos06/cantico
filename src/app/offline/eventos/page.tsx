"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, Music2, Users } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { OfflineEventsPageSkeleton } from "@/components/ui/skeletons";
import { getOfflineUserId, loadOfflineSnapshot } from "@/lib/offline/db";
import type { OfflineSnapshot } from "@/lib/offline/types";

function formatDate(value: string): string {
  const [year, month, day] = value.split("-");
  return year && month && day ? `${day}/${month}/${year}` : value;
}

export default function OfflineEventsPage() {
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
      <main className="mx-auto w-full max-w-3xl px-5 py-8 sm:px-8">
        <OfflineEventsPageSkeleton />
      </main>
    );
  }

  if (!snapshot) {
    return (
      <main className="mx-auto w-full max-w-3xl space-y-6 px-5 py-10">
        <EmptyState
          icon={CalendarDays}
          titleAs="h1"
          title="Sem eventos offline"
          description="Abra a aplicação com ligação para sincronizar os eventos deste dispositivo."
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
    <main className="mx-auto w-full max-w-3xl space-y-6 px-5 py-8 sm:px-8">
      <PageHeader
        back={{ href: "/offline", label: "Offline" }}
        title="Eventos offline"
        description={`Sincronizado em ${new Date(snapshot.syncedAt).toLocaleString("pt-PT")} · ${snapshot.organizationName}. Pode não incluir as alterações mais recentes.`}
      />

      {snapshot.events.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="Sem eventos sincronizados"
          description="Não existem eventos guardados para leitura offline neste dispositivo."
        />
      ) : (
        <div className="space-y-4">
          {snapshot.events.map((event) => {
            const detail = snapshot.eventDetails[event.id];
            return (
              <article key={event.id} className="surface space-y-3 p-4 sm:p-5">
                <div className="space-y-1">
                  <h2 className="text-base font-semibold">{event.name}</h2>
                  <p className="font-mono text-xs text-muted-foreground tabular-nums">
                    {formatDate(event.eventDate)}
                    {event.startTime ? ` · ${event.startTime}` : ""}
                    {event.responsibleName
                      ? ` · Resp. ${event.responsibleName}`
                      : ""}
                  </p>
                  {event.assignment ? (
                    <p className="text-xs text-muted-foreground">
                      A sua atribuição: {event.assignment}
                    </p>
                  ) : null}
                </div>

                {detail && detail.ministers.length > 0 ? (
                  <div className="space-y-1.5 border-t border-border pt-3">
                    <h3 className="flex items-center gap-1.5 text-xs font-semibold">
                      <Users className="size-3.5" aria-hidden="true" />
                      Equipa
                    </h3>
                    <ul className="space-y-1 text-xs text-muted-foreground">
                      {detail.ministers.map((minister) => (
                        <li key={minister.id}>
                          {minister.name} · {minister.assignment}
                          {minister.isMinister ? " · Ministro" : ""}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {detail && detail.songs.length > 0 ? (
                  <div className="space-y-1.5 border-t border-border pt-3">
                    <h3 className="flex items-center gap-1.5 text-xs font-semibold">
                      <Music2 className="size-3.5" aria-hidden="true" />
                      Setlist
                    </h3>
                    <ol className="space-y-1 text-xs text-muted-foreground">
                      {detail.songs.map((song) => (
                        <li key={song.id}>
                          {song.title} · {song.mainArtist}
                          {song.musicalKey ? ` · ${song.musicalKey}` : ""}
                        </li>
                      ))}
                    </ol>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
