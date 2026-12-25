import { Suspense } from "react";
import { cacheLife } from "next/cache";
import Link from "next/link";
import {
  Bell,
  CalendarDays,
  ChevronRight,
  ExternalLink,
  Music2,
} from "lucide-react";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/metadata";
import { AppShell } from "@/components/layout/app-shell";
import { EmptyState } from "@/components/ui/empty-state";
import { HomePageSkeleton } from "@/components/ui/skeletons";
import { requireUser } from "@/lib/auth/session";
import { parseServerEnv } from "@/lib/env";
import {
  formatEventDate,
  SETLIST_CATEGORY_LABELS,
  SPECIAL_CATEGORIES,
} from "@/lib/events/policy";
import {
  getEventDetail,
  getUpcomingAgendaEvents,
} from "@/lib/events/queries";

export const metadata: Metadata = buildPageMetadata(
  "Início",
  "Acesse sua próxima escala, eventos da igreja e atalhos do ministério de louvor.",
);

function getTodayInAppTimezone(): string {
  const timeZone = parseServerEnv().APP_TIMEZONE;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function formatWeekdayDate(eventDate: string): string {
  const date = new Date(`${eventDate}T12:00:00Z`);
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    timeZone: "UTC",
  })
    .format(date)
    .replace(".", "");
}

async function HomeContent() {
  "use cache: private";
  cacheLife("minutes");

  const user = await requireUser();
  const events = await getUpcomingAgendaEvents(
    user.id,
    user.role === "admin",
    getTodayInAppTimezone(),
  );
  const nextEvent = events[0] ?? null;
  const nextDetail = nextEvent ? await getEventDetail(nextEvent.id) : null;
  const otherEvents = events.slice(1);
  const numbered =
    nextDetail?.songs.filter((item) => item.category === "numbered") ?? [];
  const specials =
    nextDetail?.songs
      .filter((item) =>
        SPECIAL_CATEGORIES.includes(
          item.category as (typeof SPECIAL_CATEGORIES)[number],
        ),
      )
      .sort((left, right) => {
        const order: Record<string, number> = {
          offering: 1,
          communion: 2,
          post_word: 3,
        };
        return order[left.category] - order[right.category];
      }) ?? [];

  return (
    <div className="stagger-enter space-y-8">
      {nextEvent ? (
        <section aria-label="Próxima escala" className="surface p-5 sm:p-6">
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground">
                <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
                {nextEvent.assignment
                  ? nextEvent.assignment
                  : nextEvent.status === "finalized"
                    ? "Publicado"
                    : "Rascunho"}
              </span>
              {nextEvent.isMinister ? (
                <span className="chip">Ministro</span>
              ) : null}
            </div>

            <h1 className="text-3xl font-semibold leading-[1.08] tracking-[-0.03em] text-balance sm:text-4xl">
              <Link
                href={`/eventos/${nextEvent.id}`}
                prefetch
                className="rounded-md transition-opacity hover:opacity-80"
              >
                {nextEvent.name}
              </Link>
            </h1>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                <CalendarDays className="size-4" aria-hidden="true" />
                {formatWeekdayDate(nextEvent.eventDate)}
                {nextEvent.startTime ? ` · ${nextEvent.startTime}` : ""}
              </span>
              {nextEvent.responsibleName ? (
                <span>Resp. {nextEvent.responsibleName}</span>
              ) : null}
            </div>

            <div className="pt-1">
              <Link
                href={`/eventos/${nextEvent.id}`}
                prefetch
                className="btn btn-primary btn-sm"
              >
                Ver escala
                <ChevronRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <section aria-label="Próxima escala" className="space-y-4">
          <EmptyState
            icon={CalendarDays}
            title="Sem escalas futuras"
            description={
              user.role === "admin"
                ? "Crie um evento para começar a montar a próxima escala."
                : "Quando fores escalado num evento publicado, aparece aqui."
            }
            action={
              <Link
                href={user.role === "admin" ? "/eventos/novo" : "/agenda"}
                className="btn btn-brand btn-sm"
              >
                {user.role === "admin" ? "Criar evento" : "Abrir agenda"}
              </Link>
            }
          />
        </section>
      )}

      {nextEvent ? (
        <section aria-label="Setlist da próxima escala" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight">
              <Music2 className="size-4 text-primary" aria-hidden="true" />
              Setlist
            </h2>
            <Link
              href={`/eventos/${nextEvent.id}`}
              prefetch
              className="inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-xs font-medium text-primary transition-colors hover:text-primary/80"
            >
              Abrir evento
              <ChevronRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>

          {numbered.length === 0 && specials.length === 0 ? (
            <div className="surface px-4 py-6 text-center">
              <p className="text-sm text-muted-foreground">
                Setlist ainda sem músicas.
              </p>
            </div>
          ) : (
            <div className="surface divide-y divide-border overflow-hidden">
              {numbered.map((song) => (
                <div
                  key={song.id}
                  className="flex min-h-14 items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-md bg-secondary font-mono text-xs font-semibold text-muted-foreground tabular-nums">
                      {song.position ?? "-"}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-medium">
                        {song.title}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {song.versionLabel ?? song.mainArtist}
                        {song.versionPerformer
                          ? ` · ${song.versionPerformer}`
                          : ""}
                        {song.songBank === "external" ? " · Externa" : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="inline-flex items-center justify-center rounded-full bg-accent px-2.5 py-1 font-mono text-xs font-semibold text-accent-foreground tabular-nums">
                      {song.musicalKey ?? "-"}
                    </span>
                    <a
                      href={song.versionUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Ouvir ${song.title}`}
                      className="inline-flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                    >
                      <ExternalLink className="size-4" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              ))}
              {specials.map((song) => (
                <div
                  key={song.id}
                  className="flex min-h-14 items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="w-17 shrink-0 text-[11px] font-semibold tracking-wide text-primary uppercase">
                      {SETLIST_CATEGORY_LABELS[song.category]}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {song.title}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {song.versionLabel ?? song.mainArtist}
                        {song.versionPerformer
                          ? ` · ${song.versionPerformer}`
                          : ""}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center justify-center rounded-full bg-accent px-2.5 py-1 font-mono text-xs font-semibold text-accent-foreground tabular-nums">
                    {song.musicalKey ?? "-"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {otherEvents.length > 0 ? (
        <section aria-label="Próximos eventos" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold tracking-tight">
              Próximos eventos
            </h2>
            <Link
              href="/agenda"
              prefetch
              className="inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-xs font-medium text-primary transition-colors hover:text-primary/80"
            >
              Ver agenda
              <ChevronRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="surface divide-y divide-border overflow-hidden">
            {otherEvents.map((item) => (
              <Link
                key={item.id}
                href={`/eventos/${item.id}`}
                prefetch
                className="flex min-h-14 items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-secondary/50"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{item.name}</p>
                  <p className="mt-0.5 font-mono text-xs text-muted-foreground tabular-nums">
                    {formatEventDate(item.eventDate)}
                    {item.startTime ? ` · ${item.startTime}` : ""}
                  </p>
                </div>
                {item.assignment ? (
                  <span className="shrink-0 text-xs font-medium text-primary">
                    {item.assignment}
                  </span>
                ) : (
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {item.status === "finalized" ? "Publicado" : "Rascunho"}
                  </span>
                )}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section
        aria-label="Lembretes no celular"
        className="flex items-center justify-between gap-4 rounded-xl border border-primary/15 bg-accent/70 p-4"
      >
        <div className="flex min-w-0 items-start gap-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-background text-primary">
            <Bell className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium">Lembretes no celular</p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              Instale o app e ative avisos 24h antes da escala.
            </p>
          </div>
        </div>
        <Link href="/notificacoes" className="btn btn-secondary btn-sm shrink-0">
          Ativar
        </Link>
      </section>
    </div>
  );
}

export default function HomePage() {
  return (
    <AppShell>
      <Suspense fallback={<HomePageSkeleton />}>
        <HomeContent />
      </Suspense>
    </AppShell>
  );
}
