"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { ListMusic, Plus } from "lucide-react";
import { EventSongRow } from "@/components/events/event-song-row";
import {
  DEFAULT_VISIBLE_NUMBERED_SONGS,
  MAX_NUMBERED_SONGS,
} from "@/lib/events/policy";
import type { EventSongDto } from "@/lib/events/types";
import { cn } from "@/lib/utils";

const SortableSetlist = dynamic(
  () =>
    import("@/components/events/sortable-setlist").then(
      (mod) => mod.SortableSetlist,
    ),
  {
    loading: () => (
      <div
        role="status"
        aria-busy="true"
        aria-label="A carregar setlist editável"
        className="space-y-3 py-3"
      >
        <div aria-hidden="true" className="skeleton-shimmer h-14 rounded-lg" />
        <div aria-hidden="true" className="skeleton-shimmer h-14 rounded-lg" />
      </div>
    ),
  },
);

interface NumberedSetlistProps {
  eventId: string;
  items: EventSongDto[];
  canEdit: boolean;
}

export function NumberedSetlist({
  eventId,
  items,
  canEdit,
}: NumberedSetlistProps) {
  const [expanded, setExpanded] = useState(false);
  const showAllSlots =
    expanded || items.length > DEFAULT_VISIBLE_NUMBERED_SONGS;
  const visibleSlots = showAllSlots
    ? MAX_NUMBERED_SONGS
    : DEFAULT_VISIBLE_NUMBERED_SONGS;
  const emptySlots = Array.from(
    { length: Math.max(0, visibleSlots - items.length) },
    (_, index) => items.length + index + 1,
  );
  const canExpand =
    canEdit && !showAllSlots && items.length >= DEFAULT_VISIBLE_NUMBERED_SONGS;

  return (
    <section aria-label="Setlist numerado" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="section-title flex items-center gap-2">
          <ListMusic className="size-4 text-primary" aria-hidden="true" />
          Setlist numerado
        </h2>
        <span className="chip font-mono tabular-nums">
          {items.length}/{visibleSlots}
        </span>
      </div>
      <div className="surface px-4 sm:px-5">
        {items.length > 0 ? (
          canEdit ? (
            <SortableSetlist eventId={eventId} items={items} />
          ) : (
            <div className="divide-y divide-border">
              {items.map((item, index) => (
                <EventSongRow
                  key={item.id}
                  eventId={eventId}
                  item={item}
                  label={String(item.position ?? index + 1)}
                  canEdit={false}
                />
              ))}
            </div>
          )
        ) : null}
        {emptySlots.length > 0 ? (
          <div
            className={cn(
              "divide-y divide-border",
              items.length > 0 && "border-t border-border",
            )}
          >
            {emptySlots.map((position) => (
              <div
                key={position}
                className="flex min-h-14 items-center gap-3 py-3.5"
              >
                <span className="w-5 shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
                  {position}
                </span>
                <span className="text-xs text-muted-foreground">
                  {canEdit
                    ? "Posição disponível. Adicione uma música abaixo."
                    : "Posição disponível."}
                </span>
              </div>
            ))}
          </div>
        ) : null}
      </div>
      {canExpand ? (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="btn btn-outline btn-sm w-full sm:w-auto"
        >
          <Plus className="size-3.5" aria-hidden="true" />
          Adicionar mais músicas (até 10)
        </button>
      ) : null}
    </section>
  );
}
