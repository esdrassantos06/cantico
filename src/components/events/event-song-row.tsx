import type { ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import { EventSongActions } from "@/components/events/event-song-actions";
import { EventSongKeySelect } from "@/components/events/event-song-key-select";
import type { EventSongDto } from "@/lib/events/types";

interface EventSongRowProps {
  eventId: string;
  item: EventSongDto;
  label: string;
  canEdit: boolean;
  dragHandle?: ReactNode;
}

export function EventSongRow({
  eventId,
  item,
  label,
  canEdit,
  dragHandle,
}: EventSongRowProps) {
  return (
    <div className="flex items-center justify-between gap-2 py-3.5 min-h-14">
      <div className="flex items-center gap-2 min-w-0 flex-1">
        {dragHandle}
        <span className="font-mono text-xs text-muted-foreground w-5 shrink-0 tabular-nums">
          {label}
        </span>
        <div className="min-w-0">
          <p className="text-[15px] font-medium truncate">{item.title}</p>
          <p className="text-xs text-muted-foreground truncate mt-0.5">
            {item.mainArtist}
            {item.versionLabel ? ` · ${item.versionLabel}` : ""}
            {item.versionPerformer ? ` · ${item.versionPerformer}` : ""}
            {item.songBank === "external" ? " · Externa" : ""}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <a
          href={item.versionUrl}
          target="_blank"
          rel="noreferrer"
          aria-label={`Ouvir ${item.title}`}
          className="inline-flex items-center justify-center size-11 rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
        >
          <ExternalLink className="size-4" aria-hidden="true" />
        </a>
        {canEdit ? (
          <>
            <EventSongKeySelect
              eventSongId={item.id}
              musicalKey={item.musicalKey}
            />
            <EventSongActions eventId={eventId} eventSongId={item.id} />
          </>
        ) : (
          <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-mono font-semibold tabular-nums">
            {item.musicalKey ?? "-"}
          </span>
        )}
      </div>
    </div>
  );
}
