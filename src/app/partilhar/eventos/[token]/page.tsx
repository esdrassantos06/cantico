import { Suspense } from "react";
import type { Metadata } from "next";
import { ExternalLink } from "lucide-react";
import { PublicPageSkeleton } from "@/components/ui/skeletons";
import {
  formatEventDate,
  SETLIST_CATEGORY_LABELS,
  SPECIAL_CATEGORIES,
} from "@/lib/events/policy";
import { getPublicEventByToken } from "@/lib/sharing/queries";

export const metadata: Metadata = { title: "Escala partilhada" };

async function PublicEventContent({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const event = await getPublicEventByToken(token);

  if (!event) {
    return (
      <main className="min-h-dvh bg-background text-foreground px-5 py-16">
        <div className="mx-auto max-w-2xl space-y-2">
          <p className="text-xs font-medium text-primary">Cântico</p>
          <h1 className="text-2xl font-semibold tracking-[-0.03em]">
            Link inválido ou revogado
          </h1>
          <p className="text-sm text-muted-foreground">
            Este link público não está disponível. Peça um novo link ao
            administrador.
          </p>
        </div>
      </main>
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
    <main className="min-h-dvh bg-background text-foreground px-5 py-10">
      <div className="mx-auto max-w-2xl space-y-8">
        <header className="pb-4 border-b border-border space-y-2">
          <p className="text-xs font-medium text-primary">Cântico</p>
          <h1 className="text-2xl font-semibold tracking-[-0.03em]">
            {event.name}
          </h1>
          <p className="text-sm text-muted-foreground font-mono tabular-nums">
            {formatEventDate(event.eventDate)}
            {event.startTime ? ` · ${event.startTime}` : ""}
            {event.responsibleName
              ? ` · Resp. ${event.responsibleName}`
              : ""}
          </p>
        </header>

        {event.ministers.length > 0 ? (
          <section aria-label="Equipe" className="space-y-2">
            <h2 className="text-sm font-medium text-muted-foreground">
              Equipe e atribuições
            </h2>
            <div className="divide-y divide-border">
              {event.ministers.map((minister) => (
                <div
                  key={`${minister.name}-${minister.assignment}`}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <p className="text-sm font-medium">{minister.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {minister.assignment}
                    {minister.isMinister ? " · Ministro" : ""}
                  </p>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        <section aria-label="Programação" className="space-y-3">
          <h2 className="text-sm font-medium text-muted-foreground">
            Programação
          </h2>
          {numbered.length === 0 && specials.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Sem músicas definidas.
            </p>
          ) : (
            <div className="space-y-4">
              {numbered.length > 0 ? (
                <div className="divide-y divide-border">
                  {numbered.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div className="flex items-baseline gap-3 min-w-0">
                        <span className="font-mono text-xs text-muted-foreground w-5 shrink-0 tabular-nums">
                          {item.position ?? "-"}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">
                            {item.title}
                          </p>
                          <p className="text-xs text-muted-foreground truncate mt-0.5">
                            {item.mainArtist}
                            {item.versionLabel ? ` · ${item.versionLabel}` : ""}
                            {item.versionPerformer
                              ? ` · ${item.versionPerformer}`
                              : ""}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-mono font-semibold tabular-nums">
                          {item.musicalKey ?? "-"}
                        </span>
                        <a
                          href={item.versionUrl}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Ouvir ${item.title}`}
                          className="inline-flex items-center justify-center size-11 rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                        >
                          <ExternalLink className="size-4" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}

              {specials.length > 0 ? (
                <div className="divide-y divide-border border-t border-border">
                  {specials.map(({ category, item }) =>
                    item ? (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 py-3"
                      >
                        <div className="flex items-baseline gap-3 min-w-0">
                          <span className="text-xs font-medium text-primary w-20 shrink-0">
                            {SETLIST_CATEGORY_LABELS[category]}
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">
                              {item.title}
                            </p>
                            <p className="text-xs text-muted-foreground truncate mt-0.5">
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
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-mono font-semibold tabular-nums">
                            {item.musicalKey ?? "-"}
                          </span>
                          <a
                            href={item.versionUrl}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`Ouvir ${item.title}`}
                            className="inline-flex items-center justify-center size-11 rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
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

        <p className="pt-4 border-t border-border text-xs text-muted-foreground">
          Link público somente de leitura.
        </p>
      </div>
    </main>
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
