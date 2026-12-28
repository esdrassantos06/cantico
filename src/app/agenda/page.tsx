import { Suspense } from "react";
import { cacheLife } from "next/cache";
import Link from "next/link";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/metadata";
import {
  CalendarClock,
  CalendarRange,
  Check,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { EscaladoBadge, MinisterBadge } from "@/components/events/assignment-badges";
import { AppShell } from "@/components/layout/app-shell";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { EventsPageSkeleton } from "@/components/ui/skeletons";
import { requireUser } from "@/lib/auth/session";
import { parseServerEnv } from "@/lib/env";
import { getMonthGrid, isValidMonth, shiftMonth } from "@/lib/events/calendar";
import {
  isPastEventDate,
  orderAgendaEvents,
  shouldShowUpcomingSection,
} from "@/lib/events/agenda";
import { formatEventDate } from "@/lib/events/policy";
import {
  getAgendaEventsForRange,
  getUpcomingAgendaEvents,
  type AgendaItem,
} from "@/lib/events/queries";

export const metadata: Metadata = buildPageMetadata(
  "Agenda",
  "Acompanhe eventos e escalas do mês do ministério de louvor.",
);

function getCurrentMonth(): string {
  const timeZone = parseServerEnv().APP_TIMEZONE;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}`;
}

async function AgendaContent({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string }>;
}) {
  const params = await searchParams;
  return <AgendaView monthParam={params.mes} />;
}

async function AgendaView({ monthParam }: { monthParam?: string }) {
  "use cache: private";
  cacheLife("minutes");

  const user = await requireUser();
  const { APP_TIMEZONE } = parseServerEnv();
  const currentMonth = getCurrentMonth();
  const todayKey = new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const month =
    monthParam && isValidMonth(monthParam) ? monthParam : currentMonth;
  const [year, monthNumber] = month.split("-").map(Number);
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const startDate = `${month}-01`;
  const endDate = `${month}-${String(daysInMonth).padStart(2, "0")}`;
  const isAdmin = user.role === "admin";
  const events = await getAgendaEventsForRange(
    user.id,
    isAdmin,
    startDate,
    endDate,
  );
  const showUpcoming = shouldShowUpcomingSection(
    month,
    currentMonth,
    events,
    todayKey,
  );
  const upcomingEvents = showUpcoming
    ? await getUpcomingAgendaEvents(user.id, isAdmin, todayKey)
    : [];
  const orderedEvents = orderAgendaEvents(events, todayKey);

  const eventsByDate = new Map<string, AgendaItem[]>();
  for (const item of events) {
    eventsByDate.set(item.eventDate, [
      ...(eventsByDate.get(item.eventDate) ?? []),
      item,
    ]);
  }

  const firstDay = new Date(Date.UTC(year, monthNumber - 1, 1));
  const cells = getMonthGrid(month);
  const monthLabel = new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(firstDay);

  return (
    <div className="stagger-enter space-y-6">
      <PageHeader
        title="Agenda"
        description={
          user.role === "admin"
            ? "Calendário de eventos e escalas da igreja."
            : "Escalas publicadas no mês, com a tua atribuição em destaque."
        }
        meta={
          <p className="text-sm font-medium text-primary capitalize">
            {monthLabel}
          </p>
        }
        actions={
          <div className="flex items-center gap-1.5">
            {month !== currentMonth ? (
              <Link href="/agenda" prefetch className="btn btn-outline btn-sm">
                Hoje
              </Link>
            ) : null}
            <Link
              href={`/agenda?mes=${shiftMonth(month, -1)}`}
              prefetch
              aria-label="Mês anterior"
              className="btn btn-secondary btn-icon"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </Link>
            <Link
              href={`/agenda?mes=${shiftMonth(month, 1)}`}
              prefetch
              aria-label="Próximo mês"
              className="btn btn-secondary btn-icon"
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        }
      />

      <section aria-label="Calendário mensal" className="surface space-y-1 p-3 sm:p-4">
        <div className="grid grid-cols-7 gap-1 border-b border-border pb-2 text-center text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
          {["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((day) => (
            <span key={day} className="py-1">
              {day}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1 pt-1 sm:gap-1.5">
          {cells.map((day, index) => {
            if (day === null) {
              return <div key={`empty-${index}`} className="h-14 sm:h-16" />;
            }
            const dateKey = `${month}-${String(day).padStart(2, "0")}`;
            const dayEvents = eventsByDate.get(dateKey) ?? [];
            const isToday = dateKey === todayKey;
            const isPastDay = dateKey < todayKey;
            const hasEvents = dayEvents.length > 0;
            return (
              <div
                key={dateKey}
                aria-current={isToday ? "date" : undefined}
                title={
                  hasEvents
                    ? dayEvents.map((item) => item.name).join("\n")
                    : undefined
                }
                className={cn(
                  "flex h-14 flex-col items-center justify-between rounded-xl p-1.5 transition-colors sm:h-16 sm:p-2",
                  hasEvents &&
                    (isPastDay ? "bg-secondary/60" : "bg-accent"),
                  !hasEvents && "bg-transparent",
                  isToday && "ring-1 ring-primary/60 ring-inset",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "inline-flex size-6 items-center justify-center rounded-full font-mono text-xs tabular-nums",
                    isToday && "bg-primary font-semibold text-primary-foreground",
                    !isToday &&
                      hasEvents &&
                      !isPastDay &&
                      "font-semibold text-accent-foreground",
                    (!isToday && (!hasEvents || isPastDay)) &&
                      "text-muted-foreground",
                  )}
                >
                  {day}
                </span>
                <span className="sr-only">
                  {day} de {monthLabel}
                  {isToday ? ", hoje" : ""}
                  {hasEvents
                    ? `: ${dayEvents.map((item) => item.name).join(", ")}`
                    : ", sem eventos"}
                </span>
                {hasEvents ? (
                  <span
                    aria-hidden="true"
                    className="flex items-center gap-0.5"
                  >
                    {dayEvents.slice(0, 3).map((item, dotIndex) => (
                      <span
                        key={`${item.id}-${dotIndex}`}
                        className={cn(
                          "size-1.5 rounded-full",
                          isPastDay ? "bg-muted-foreground/50" : "bg-primary",
                        )}
                      />
                    ))}
                    {dayEvents.length > 3 ? (
                      <span
                        className={cn(
                          "font-mono text-[9px] font-semibold tabular-nums",
                          isPastDay
                            ? "text-muted-foreground"
                            : "text-primary",
                        )}
                      >
                        +{dayEvents.length - 3}
                      </span>
                    ) : null}
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      <section aria-label="Eventos do mês" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="section-title flex items-center gap-2">
            <CalendarRange className="size-4 text-primary" aria-hidden="true" />
            {user.role === "admin"
              ? "Todos os eventos do mês"
              : "Escalas publicadas no mês"}
          </h2>
          <span className="chip font-mono tabular-nums">{events.length}</span>
        </div>
        {events.length === 0 ? (
          <EmptyState
            icon={CalendarRange}
            title="Nenhum evento neste mês"
            description={
              user.role === "admin"
                ? "Escolha outro mês ou crie um novo evento."
                : "Escolha outro mês para consultar as escalas publicadas."
            }
          />
        ) : (
          <div className="stagger-enter surface divide-y divide-border overflow-hidden">
            {orderedEvents.map((item) => (
              <AgendaEventRow key={item.id} item={item} todayKey={todayKey} />
            ))}
          </div>
        )}
      </section>

      {showUpcoming ? (
        <section aria-label="Próximas escalas" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="section-title flex items-center gap-2">
              <CalendarClock className="size-4 text-primary" aria-hidden="true" />
              {isAdmin ? "Próximos eventos" : "Próximas escalas"}
            </h2>
            <div className="flex items-center gap-2">
              {month !== currentMonth ? (
                <Link href="/agenda" prefetch className="btn btn-outline btn-sm">
                  Mês atual
                </Link>
              ) : null}
              <span className="chip font-mono tabular-nums">
                {upcomingEvents.length}
              </span>
            </div>
          </div>
          {upcomingEvents.length === 0 ? (
            <EmptyState
              icon={CalendarClock}
              title={
                isAdmin ? "Sem eventos futuros" : "Sem escalas futuras"
              }
              description={
                isAdmin
                  ? "Crie um evento para ver a próxima data aqui."
                  : "As próximas escalas publicadas aparecem aqui."
              }
            />
          ) : (
            <div className="stagger-enter surface divide-y divide-border overflow-hidden">
              {upcomingEvents.map((item) => (
                <AgendaEventRow key={item.id} item={item} todayKey={todayKey} />
              ))}
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}

function AgendaEventRow({
  item,
  todayKey,
}: {
  item: AgendaItem;
  todayKey: string;
}) {
  const isPast = isPastEventDate(item.eventDate, todayKey);
  return (
    <Link
      href={`/eventos/${item.id}`}
      prefetch
      className={cn(
        "flex min-h-16 items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-secondary/50 active:bg-secondary/70 sm:px-5",
        isPast && "bg-secondary/30",
      )}
    >
      <div className="min-w-0 space-y-1">
        <p
          className={cn(
            "truncate text-sm font-medium",
            isPast && "text-muted-foreground",
          )}
        >
          {item.name}
        </p>
        <p className="truncate font-mono text-xs text-muted-foreground tabular-nums">
          {formatEventDate(item.eventDate)}
          {item.startTime ? ` · ${item.startTime}` : ""}
          {item.responsibleName ? ` · Resp. ${item.responsibleName}` : ""}
        </p>
      </div>
      <div className="flex max-w-[60%] shrink-0 flex-wrap items-center justify-end gap-1.5">
        {isPast ? (
          <span className="chip shrink-0">
            <Check className="size-3" aria-hidden="true" />
            Passado
          </span>
        ) : null}
        {item.assignment ? (
          <>
            <EscaladoBadge assignment={item.assignment} />
            {item.isMinister ? <MinisterBadge /> : null}
          </>
        ) : !isPast ? (
          <span className="chip shrink-0">
            {item.status === "finalized" ? "Publicado" : "Rascunho"}
          </span>
        ) : item.status === "draft" ? (
          <span className="chip shrink-0">Rascunho</span>
        ) : null}
      </div>
    </Link>
  );
}

export default function AgendaPage({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string }>;
}) {
  return (
    <AppShell>
      <Suspense fallback={<EventsPageSkeleton />}>
        <AgendaContent searchParams={searchParams} />
      </Suspense>
    </AppShell>
  );
}
