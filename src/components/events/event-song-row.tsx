"use client";

import { useState, type ReactNode } from "react";
import { ExternalLink, Play, X } from "lucide-react";
import { EventSongActions } from "@/components/events/event-song-actions";
import { EventSongKeySelect } from "@/components/events/event-song-key-select";
import { SongBpmBadge } from "@/components/ui/song-bpm-badge";
import type { EventSongDto } from "@/lib/events/types";
import { parseMediaUrl } from "@/lib/repertoire/media";
import { cn } from "@/lib/utils";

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
  const isNumbered = /^\d+$/.test(label);
  const preview = parseMediaUrl(item.versionUrl);
  const [previewOpen, setPreviewOpen] = useState(false);

  return (
    <div className="py-3">
      <div className="flex min-h-10 items-center justify-between gap-2">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        {dragHandle}
        <span
          className={cn(
            "shrink-0",
            isNumbered
              ? "w-5 font-mono text-xs text-muted-foreground tabular-nums"
              : "w-16 text-[10px] leading-tight font-semibold tracking-wide text-primary uppercase",
          )}
        >
          {label}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[15px] font-medium">{item.title}</p>
          <div className="mt-0.5 flex min-w-0 items-center gap-1.5">
            {canEdit ? <SongBpmBadge bpm={item.bpm} /> : null}
            <p className="truncate text-xs text-muted-foreground">
              {item.mainArtist}
              {item.versionLabel ? ` · ${item.versionLabel}` : ""}
              {item.versionPerformer ? ` · ${item.versionPerformer}` : ""}
              {item.songBank === "external" ? " · Externa" : ""}
            </p>
          </div>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-0.5">
        {preview ? (
          <button
            type="button"
            onClick={() => setPreviewOpen((open) => !open)}
            aria-expanded={previewOpen}
            aria-label={
              previewOpen
                ? `Fechar preview de ${item.title}`
                : `Ouvir aqui ${item.title}`
            }
            className="inline-flex size-11 items-center justify-center rounded-full text-primary transition-colors hover:bg-secondary"
          >
            {previewOpen ? (
              <X className="size-4" aria-hidden="true" />
            ) : (
              <Play className="size-4" aria-hidden="true" />
            )}
          </button>
        ) : null}
        <a
          href={item.versionUrl}
          target="_blank"
          rel="noreferrer"
          aria-label={`Ouvir ${item.title}`}
          className="inline-flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <ExternalLink className="size-4" aria-hidden="true" />
        </a>
        {canEdit ? (
          <>
            <EventSongKeySelect
              eventSongId={item.id}
              songTitle={item.title}
              musicalKey={item.musicalKey}
            />
            <EventSongActions
              eventId={eventId}
              eventSongId={item.id}
              songTitle={item.title}
            />
          </>
        ) : (
          <>
            <span className="inline-flex items-center justify-center rounded-full bg-accent px-2.5 py-1 font-mono text-xs font-semibold text-accent-foreground tabular-nums">
              {item.musicalKey ?? "-"}
            </span>
            <SongBpmBadge bpm={item.bpm} />
          </>
        )}
      </div>
      </div>
      {previewOpen && preview ? (
        <div className="mt-2 pl-0 sm:pl-7">
          {preview.provider === "youtube" ? (
            <iframe
              src={preview.embedUrl}
              title={`Preview YouTube de ${item.title}`}
              className="aspect-video w-full rounded-xl border border-border"
              allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
            />
          ) : (
            <iframe
              src={preview.embedUrl}
              title={`Preview Spotify de ${item.title}`}
              className="h-24 w-full rounded-xl border border-border"
              allow="encrypted-media; clipboard-write; fullscreen; picture-in-picture"
              loading="lazy"
            />
          )}
        </div>
      ) : null}
    </div>
  );
}
