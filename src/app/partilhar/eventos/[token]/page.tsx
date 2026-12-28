import { Suspense } from "react";
import type { Metadata } from "next";
import { ExternalLink, Music2, Users } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { MinisterBadge } from "@/components/events/assignment-badges";
import { PageHeader } from "@/components/ui/page-header";
import { SongBpmBadge } from "@/components/ui/song-bpm-badge";
import { PublicPageSkeleton } from "@/components/ui/skeletons";
import { PublicShell } from "@/components/sharing/public-shell";
import {
  formatEventDate,
  SETLIST_CATEGORY_LABELS,
  SPECIAL_CATEGORIES,
} from "@/lib/events/policy";
import { getPublicEventByToken } from "@/lib/sharing/queries";
import { buildPageMetadata } from "@/lib/metadata";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const { token } = await params;
  const event = await getPublicEventByToken(token);
  if (!event) {
    return buildPageMetadata(
      "Escala partilhada",
      "Escala partilhada com equipe, atribuições e setlist.",
    );
  }

  return buildPageMetadata(
    event.name,
    `Escala de ${formatEventDate(event.eventDate)} com equipe, atribuições e setlist.`,
  );
}

async function PublicEventContent({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const event = await getPublicEventByToken(token);

  if (!event) {
    return (
      <PublicShell>
        <EmptyState
          icon={Music2}
          titleAs="h1"
          title="Link inválido ou revogado"
          description="Este link público não está disponível. Peça um novo link ao administrador."
        />
      </PublicShell>
    );
  }

  const numbered = event.songs.filter(
    (item) => item.category === "numbered",
  );
  const specials = SPECIAL_CATEGORIES.map((category) => ({
    category,
    item: event.songs.find((song) => song.category === category) ?? null,
  })).filter((entry) => entry.item !== null);

  return (
    <PublicShell>
      <div className="stagger-enter space-y-8">
        <PageHeader
          badge={
            <span className="chip bg-accent text-accent-foreground">
              Escala partilhada
            </span>
          }
          title={event.name}
          meta={
            <p className="font-mono text-sm text-muted-foreground tabular-nums">
              {formatEventDate(event.eventDate)}
              {event.startTime ? ` · ${event.startTime}` : ""}
              {event.responsibleName
                ? ` · Resp. ${event.responsibleName}`
                : ""}
            </p>
          }
        />

        {event.ministers.length > 0 ? (
          <section aria-label="Equipe" className="space-y-3">
            <div className="flex items-center gap-2">
              <h2 className="section-title flex items-center gap-2">
                <Users className="size-4 text-primary" aria-hidden="true" />
                Equipe e atribuições
              </h2>
            </div>
            <div className="surface divide-y divide-border px-4 sm:px-5">
              {event.ministers.map((minister) => (
                <div
                  key={`${minister.name}-${minister.assignment}`}
                  className="flex min-h-14 items-center justify-between gap-3 py-3.5"
                >
                  <p className="truncate text-sm font-medium">{minister.name}</p>
                  <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                    <span className="rounded-full bg-secondary px-2.5 py-1 text-xs text-muted-foreground">
                      {minister.assignment}
                    </span>
                    {minister.isMinister ? <MinisterBadge /> : null}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        <section aria-label="Programação" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="section-title flex items-center gap-2">
              <Music2 className="size-4 text-primary" aria-hidden="true" />
              Programação
            </h2>
            <span className="chip font-mono tabular-nums">
              {event.songs.length}
            </span>
          </div>

          {numbered.length === 0 && specials.length === 0 ? (
            <div className="surface px-4 py-6 text-center">
              <p className="text-sm text-muted-foreground">
                Sem músicas definidas.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {numbered.length > 0 ? (
                <div className="surface divide-y divide-border px-4 sm:px-5">
                  {numbered.map((item) => (
                    <div
                      key={item.id}
                      className="flex min-h-16 items-center justify-between gap-3 py-3.5"
                    >
                      <div className="flex min-w-0 items-baseline gap-3">
                        <span className="w-5 shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
                          {item.position ?? "-"}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[15px] font-medium">
                            {item.title}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            {item.mainArtist}
                            {item.versionLabel
                              ? ` · ${item.versionLabel}`
                              : ""}
                            {item.versionPerformer
                              ? ` · ${item.versionPerformer}`
                              : ""}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <span className="inline-flex items-center justify-center rounded-full bg-accent px-2.5 py-1 font-mono text-xs font-semibold text-accent-foreground tabular-nums">
                          {item.musicalKey ?? "-"}
                        </span>
                        <SongBpmBadge bpm={item.bpm} />
                        <a
                          href={item.versionUrl}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Ouvir ${item.title}`}
                          className="inline-flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                        >
                          <ExternalLink className="size-4" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}

              {specials.length > 0 ? (
                <div className="surface divide-y divide-border px-4 sm:px-5">
                  {specials.map(({ category, item }) =>
                    item ? (
                      <div
                        key={item.id}
                        className="flex min-h-16 items-center justify-between gap-3 py-3.5"
                      >
                        <div className="flex min-w-0 items-baseline gap-3">
                          <span className="w-16 shrink-0 text-[10px] leading-tight font-semibold tracking-wide text-primary uppercase">
                            {SETLIST_CATEGORY_LABELS[category]}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-[15px] font-medium">
                              {item.title}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-muted-foreground">
                              {item.mainArtist}
                              {item.versionLabel
                                ? ` · ${item.versionLabel}`
                                : ""}
                              {item.versionPerformer
                                ? ` · ${item.versionPerformer}`
                                : ""}
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <span className="inline-flex items-center justify-center rounded-full bg-accent px-2.5 py-1 font-mono text-xs font-semibold text-accent-foreground tabular-nums">
                            {item.musicalKey ?? "-"}
                          </span>
                          <SongBpmBadge bpm={item.bpm} />
                          <a
                            href={item.versionUrl}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`Ouvir ${item.title}`}
                            className="inline-flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                          >
                            <ExternalLink
                              className="size-4"
                              aria-hidden="true"
                            />
                          </a>
                        </div>
                      </div>
                    ) : null,
                  )}
                </div>
              ) : null}
            </div>
          )}
        </section>
      </div>
    </PublicShell>
  );
}

export default function PublicEventPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense fallback={<PublicPageSkeleton />}>
      <PublicEventContent params={params} />
    </Suspense>
  );
}
