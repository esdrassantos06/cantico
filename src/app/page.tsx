import { Suspense } from "react";
import Link from "next/link";
import { ChevronRight, ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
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

export const metadata: Metadata = { title: "Início" };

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
    <div className="space-y-8">
      {nextEvent ? (
        <section
          aria-label="Próxima escala"
          className="pb-6 border-b border-border space-y-2"
        >
          <p className="text-xs font-medium text-primary">
            {nextEvent.assignment
              ? `${nextEvent.assignment}${nextEvent.isMinister ? " · Ministro" : ""}`
              : nextEvent.status === "finalized"
                ? "Publicado"
                : "Rascunho"}
          </p>
          <h1 className="text-2xl md:text-3xl font-semibold tracking-[-0.03em] leading-tight text-balance">
            <Link
              href={`/eventos/${nextEvent.id}`}
              className="hover:opacity-80 transition-opacity"
            >
              {nextEvent.name}
            </Link>
          </h1>
          <p className="text-sm text-muted-foreground font-mono tabular-nums">
            {formatWeekdayDate(nextEvent.eventDate)}
            {nextEvent.startTime ? ` · ${nextEvent.startTime}` : ""}
            {nextEvent.responsibleName
              ? ` · Resp. ${nextEvent.responsibleName}`
              : ""}
          </p>
        </section>
      ) : (
        <section className="pb-6 border-b border-border space-y-2">
          <p className="text-xs font-medium text-primary">Início</p>
          <h1 className="text-2xl md:text-3xl font-semibold tracking-[-0.03em]">
            Sem escalas futuras
          </h1>
          <p className="text-sm text-muted-foreground">
            {user.role === "admin"
              ? "Crie um evento para começar a montar a próxima escala."
              : "Quando fores escalado num evento publicado, aparece aqui."}
          </p>
          <Link
            href={user.role === "admin" ? "/eventos/novo" : "/agenda"}
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline py-2"
          >
            {user.role === "admin" ? "Criar evento" : "Abrir agenda"}
            <ChevronRight className="size-3.5" aria-hidden="true" />
          </Link>
        </section>
      )}

      {nextEvent ? (
        <section aria-label="Setlist da próxima escala" className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-muted-foreground">
              Setlist
            </h2>
            <Link
              href={`/eventos/${nextEvent.id}`}
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline py-2"
            >
              Abrir evento
              <ChevronRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
          {numbered.length === 0 && specials.length === 0 ? (
            <p className="text-sm text-muted-foreground py-2">
              Setlist ainda sem músicas.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {numbered.map((song) => (
                <div
                  key={song.id}
                  className="flex items-center justify-between gap-3 py-3.5 min-h-14"
                >
                  <div className="flex items-baseline gap-3.5 min-w-0">
                    <span className="font-mono text-xs text-muted-foreground w-5 shrink-0 tabular-nums">
                      {song.position ?? "-"}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[15px] font-medium truncate">
                        {song.title}
                      </p>
                      <p className="text-xs text-muted-foreground truncate mt-0.5">
                        {song.versionLabel ?? song.mainArtist}
                        {song.versionPerformer
                          ? ` · ${song.versionPerformer}`
                          : ""}
                        {song.songBank === "external" ? " · Externa" : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="inline-flex items-center justify-center rounded-full bg-secondary px-2.5 py-1 text-xs font-mono font-semibold tabular-nums">
                      {song.musicalKey ?? "-"}
                    </span>
                    <a
                      href={song.versionUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Ouvir ${song.title}`}
                      className="inline-flex items-center justify-center size-10 rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                    >
                      <ExternalLink className="size-4" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              ))}
              {specials.map((song) => (
                <div
                  key={song.id}
                  className="flex items-center justify-between gap-3 py-3.5 min-h-14"
                >
                  <div className="flex items-baseline gap-3.5 min-w-0">
                    <span className="text-xs font-medium text-primary w-20 shrink-0">
                      {SETLIST_CATEGORY_LABELS[song.category]}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">
                        {song.title}
                      </p>
                      <p className="text-xs text-muted-foreground truncate mt-0.5">
                        {song.versionLabel ?? song.mainArtist}
                        {song.versionPerformer
                          ? ` · ${song.versionPerformer}`
                          : ""}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center justify-center rounded-full bg-secondary px-2.5 py-1 text-xs font-mono font-semibold tabular-nums shrink-0">
                    {song.musicalKey ?? "-"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {otherEvents.length > 0 ? (
        <section aria-label="Próximos eventos" className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-muted-foreground">
              Próximos eventos
            </h2>
            <Link
              href="/agenda"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline py-2"
            >
              Ver agenda
              <ChevronRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="divide-y divide-border">
            {otherEvents.map((item) => (
              <Link
                key={item.id}
                href={`/eventos/${item.id}`}
                className="flex items-center justify-between gap-3 py-3.5 min-h-12 hover:opacity-80 transition-opacity"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{item.name}</p>
                  <p className="text-xs text-muted-foreground font-mono tabular-nums mt-0.5">
                    {formatEventDate(item.eventDate)}
                    {item.startTime ? ` · ${item.startTime}` : ""}
                  </p>
                </div>
                {item.assignment ? (
                  <span className="text-xs font-medium text-primary shrink-0">
                    {item.assignment}
                  </span>
                ) : (
                  <span className="text-xs text-muted-foreground shrink-0">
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
        className="rounded-xl bg-secondary p-4 flex items-center justify-between gap-4"
      >
        <div className="min-w-0">
          <p className="text-sm font-medium">Lembretes no celular</p>
          <p className="text-xs text-muted-foreground truncate mt-0.5">
            Instale o app e ative avisos 24h antes da escala.
          </p>
        </div>
        <Link
          href="/notificacoes"
          className="text-xs font-semibold text-primary hover:underline shrink-0 py-2 px-1"
        >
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
