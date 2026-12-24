import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import {ChevronLeft, ChevronRight} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { EventsPageSkeleton } from "@/components/ui/skeletons";
import { requireUser } from "@/lib/auth/session";
import { parseServerEnv } from "@/lib/env";
import { formatEventDate } from "@/lib/events/policy";
import {
  getAgendaEventsForRange,
  type AgendaItem,
} from "@/lib/events/queries";

export const metadata: Metadata = { title: "Agenda" };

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

function isValidMonth(value: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

function shiftMonth(month: string, delta: number): string {
  const [year, monthNumber] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, monthNumber - 1 + delta, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

async function AgendaContent({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const month =
    params.mes && isValidMonth(params.mes) ? params.mes : getCurrentMonth();
  const [year, monthNumber] = month.split("-").map(Number);
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const startDate = `${month}-01`;
  const endDate = `${month}-${String(daysInMonth).padStart(2, "0")}`;
  const events = await getAgendaEventsForRange(
    user.id,
    user.role === "admin",
    startDate,
    endDate,
  );

  const eventsByDate = new Map<string, AgendaItem[]>();
  for (const item of events) {
    eventsByDate.set(item.eventDate, [
      ...(eventsByDate.get(item.eventDate) ?? []),
      item,
    ]);
  }

  const firstDay = new Date(Date.UTC(year, monthNumber - 1, 1));
  const startOffset = (firstDay.getUTCDay() + 6) % 7;
  const cells: (number | null)[] = [
    ...Array.from({ length: startOffset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];
  const monthLabel = new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(firstDay);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 pb-4 border-b border-border">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.03em]">Agenda</h1>
          <p className="text-sm text-muted-foreground mt-1 capitalize">
            {monthLabel}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <Link
            href={`/agenda?mes=${shiftMonth(month, -1)}`}
            aria-label="Mês anterior"
            className="inline-flex items-center justify-center size-11 rounded-full bg-secondary hover:opacity-80 transition-opacity"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </Link>
          <Link
            href={`/agenda?mes=${shiftMonth(month, 1)}`}
            aria-label="Próximo mês"
            className="inline-flex items-center justify-center size-11 rounded-full bg-secondary hover:opacity-80 transition-opacity"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <section aria-label="Calendário mensal" className="space-y-2">
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-muted-foreground">
          {["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((day) => (
            <span key={day} className="py-1 font-medium">
              {day}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((day, index) => {
            if (day === null) {
              return <div key={`empty-${index}`} className="h-14 rounded-lg" />;
            }
            const dateKey = `${month}-${String(day).padStart(2, "0")}`;
            const dayEvents = eventsByDate.get(dateKey) ?? [];
            return (
              <div
                key={dateKey}
                className={
                  dayEvents.length > 0
                    ? "h-14 rounded-lg border border-primary/30 bg-accent p-1.5 flex flex-col justify-between"
                    : "h-14 rounded-lg border border-border p-1.5 flex flex-col justify-between"
                }
              >
                <span className="font-mono text-xs tabular-nums">{day}</span>
                {dayEvents.length > 0 ? (
                  <span
                    className="self-center size-2 rounded-full bg-primary"
                    aria-label={`${dayEvents.length} evento(s)`}
                  />
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      <section aria-label="Eventos do mês" className="space-y-2">
        <h2 className="text-sm font-medium text-muted-foreground">
          {user.role === "admin"
            ? "Todos os eventos do mês"
            : "As minhas escalas no mês"}
        </h2>
        {events.length === 0 ? (
          <p className="text-sm text-muted-foreground py-4">
            Nenhum evento neste mês.
          </p>
        ) : (
          <div className="divide-y divide-border">
            {events.map((item) => (
              <Link
                key={item.id}
                href={`/eventos/${item.id}`}
                className="flex items-center justify-between gap-3 py-3.5 min-h-14 hover:opacity-80 transition-opacity"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{item.name}</p>
                  <p className="text-xs text-muted-foreground font-mono tabular-nums mt-0.5">
                    {formatEventDate(item.eventDate)}
                    {item.startTime ? ` · ${item.startTime}` : ""}
                    {item.responsibleName
                      ? ` · Resp. ${item.responsibleName}`
                      : ""}
                  </p>
                </div>
                <span
                  className={
                    item.assignment
                      ? "text-xs font-medium text-primary shrink-0"
                      : "text-xs text-muted-foreground shrink-0"
                  }
                >
                  {item.assignment
                    ? `${item.assignment}${item.isMinister ? " · Ministro" : ""}`
                    : item.status === "finalized"
                      ? "Publicado"
                      : "Rascunho"}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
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
