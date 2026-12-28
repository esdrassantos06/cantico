"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { flushSync } from "react-dom";
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  UserRound,
} from "lucide-react";
import {
  EscaladoBadge,
  MinisterBadge,
} from "@/components/events/assignment-badges";
import type { AgendaItem } from "@/lib/events/queries";
import { EVENT_STATUS_LABELS, formatEventDate } from "@/lib/events/policy";
import { runViewTransition } from "@/lib/motion/view-transition";
import { cn } from "@/lib/utils";

interface AgendaEventRowProps {
  item: AgendaItem;
  todayKey: string;
}

export function AgendaEventRow({ item, todayKey }: AgendaEventRowProps) {
  const [expanded, setExpanded] = useState(false);
  const panelId = useId();
  const isPast = item.eventDate < todayKey;

  function toggleDetails() {
    void runViewTransition(() => {
      flushSync(() => setExpanded((current) => !current));
    });
  }

  return (
    <article
      style={{ viewTransitionName: `agenda-event-${item.id}` }}
      className={cn(isPast && "bg-secondary/30")}
    >
      <div className="flex items-stretch">
        <Link
          href={`/eventos/${item.id}`}
          prefetch
          className="flex min-h-16 flex-1 items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-secondary/50 active:bg-secondary/70 sm:px-5"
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
          <div className="flex max-w-[55%] shrink-0 flex-wrap items-center justify-end gap-1.5">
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
              <span
                className={
                  item.status === "cancelled"
                    ? "chip shrink-0 bg-destructive/10 text-destructive"
                    : "chip shrink-0"
                }
              >
                {EVENT_STATUS_LABELS[item.status]}
              </span>
            ) : item.status === "draft" || item.status === "cancelled" ? (
              <span
                className={
                  item.status === "cancelled"
                    ? "chip shrink-0 bg-destructive/10 text-destructive"
                    : "chip shrink-0"
                }
              >
                {EVENT_STATUS_LABELS[item.status]}
              </span>
            ) : null}
          </div>
        </Link>
        <button
          type="button"
          onClick={toggleDetails}
          aria-expanded={expanded}
          aria-controls={panelId}
          aria-label={`${expanded ? "Ocultar" : "Ver"} detalhes de ${item.name}`}
          className="flex w-12 shrink-0 items-center justify-center border-l border-border text-muted-foreground transition-colors hover:bg-secondary/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
        >
          <ChevronDown
            className={cn(
              "size-4 transition-transform duration-200",
              expanded && "rotate-180",
            )}
            aria-hidden="true"
          />
        </button>
      </div>

      {expanded ? (
        <div
          id={panelId}
          className="agenda-detail-enter grid gap-3 border-t border-border bg-background/60 px-4 py-4 text-xs sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end sm:px-5"
        >
          <dl className="grid gap-2 sm:grid-cols-2">
            <div className="flex items-center gap-2">
              <CalendarDays
                className="size-3.5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <dt className="sr-only">Data</dt>
              <dd className="font-mono tabular-nums">
                {formatEventDate(item.eventDate)}
              </dd>
            </div>
            <div className="flex items-center gap-2">
              <Clock
                className="size-3.5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <dt className="sr-only">Hora</dt>
              <dd className="font-mono tabular-nums">
                {item.startTime ?? "Hora não definida"}
              </dd>
            </div>
            <div className="flex items-center gap-2">
              <UserRound
                className="size-3.5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <dt className="sr-only">Responsável</dt>
              <dd className="truncate">
                {item.responsibleName ?? "Sem responsável"}
              </dd>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "size-1.5 shrink-0 rounded-full",
                  item.status === "finalized"
                    ? "bg-primary"
                    : "bg-muted-foreground",
                )}
                aria-hidden="true"
              />
              <dt className="sr-only">Estado</dt>
              <dd>
                {EVENT_STATUS_LABELS[item.status]}
                {item.assignment ? ` · ${item.assignment}` : ""}
              </dd>
            </div>
          </dl>
          <Link
            href={`/eventos/${item.id}`}
            prefetch
            className="btn btn-primary btn-sm justify-self-start sm:justify-self-end"
          >
            Abrir evento
            <ChevronRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      ) : null}
    </article>
  );
}
