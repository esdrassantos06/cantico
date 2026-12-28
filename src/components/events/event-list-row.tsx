import Link from "next/link";
import { Check, ChevronRight } from "lucide-react";
import {
  EscaladoBadge,
  MinisterBadge,
} from "@/components/events/assignment-badges";
import { isPastEvent } from "@/lib/events/agenda";
import { EVENT_STATUS_LABELS, formatEventDate } from "@/lib/events/policy";
import type { AgendaItem } from "@/lib/events/queries";
import { cn } from "@/lib/utils";

export function EventListRow({
  item,
  todayKey,
  isAdmin,
}: {
  item: AgendaItem;
  todayKey: string;
  isAdmin: boolean;
}) {
  const isPast = isPastEvent(item, todayKey) && item.status !== "cancelled";
  const href = isPast ? `/historico/${item.id}` : `/eventos/${item.id}`;
  const showStatus = !isPast
    ? !item.assignment || isAdmin
    : isAdmin && (item.status === "draft" || item.status === "cancelled");

  return (
    <Link
      href={href}
      prefetch
      className={cn(
        "flex min-h-16 items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-secondary/50 sm:px-5",
        isPast && "bg-secondary/30",
      )}
    >
      <div className="min-w-0 space-y-1">
        <p
          className={cn(
            "truncate text-[15px] font-medium",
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
      <div className="flex shrink-0 items-center gap-2">
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          {isPast ? (
            <span className="chip shrink-0">
              <Check className="size-3" aria-hidden="true" />
              Passado
            </span>
          ) : null}
          {item.assignment ? (
            <EscaladoBadge assignment={item.assignment} />
          ) : null}
          {item.assignment && item.isMinister ? <MinisterBadge /> : null}
          {showStatus ? (
            <span
              className={
                item.status === "finalized"
                  ? "chip bg-accent text-accent-foreground"
                  : item.status === "cancelled"
                    ? "chip bg-destructive/10 text-destructive"
                    : "chip"
              }
            >
              {EVENT_STATUS_LABELS[item.status]}
            </span>
          ) : null}
        </div>
        <ChevronRight
          className="size-4 text-muted-foreground"
          aria-hidden="true"
        />
      </div>
    </Link>
  );
}
