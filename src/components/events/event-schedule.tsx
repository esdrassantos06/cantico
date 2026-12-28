"use client";

import { useState } from "react";
import { ExternalLink, Music2, Play, Users, X } from "lucide-react";
import { MinisterBadge } from "@/components/events/assignment-badges";
import { SongBpmBadge } from "@/components/ui/song-bpm-badge";
import { parseMediaUrl } from "@/lib/repertoire/media";
import {
  SETLIST_CATEGORY_LABELS,
  SPECIAL_CATEGORIES,
  type SetlistCategory,
} from "@/lib/events/policy";

export type EventScheduleMinister = {
  name: string;
  assignment: string;
  isMinister: boolean;
};

export type EventScheduleSong = {
  id: string;
  category: SetlistCategory;
  position: number | null;
  title: string;
  mainArtist: string;
  versionLabel: string | null;
  versionPerformer: string | null;
  versionUrl: string;
  musicalKey: string | null;
  bpm: number | null;
};

function SongMeta({ item }: { item: EventScheduleSong }) {
  return (
    <p className="mt-0.5 truncate text-xs text-muted-foreground">
      {item.mainArtist}
      {item.versionLabel ? ` · ${item.versionLabel}` : ""}
      {item.versionPerformer ? ` · ${item.versionPerformer}` : ""}
    </p>
  );
}

function SongActions({
  item,
  previewOpen,
  onTogglePreview,
  hasPreview,
}: {
  item: EventScheduleSong;
  previewOpen: boolean;
  onTogglePreview: () => void;
  hasPreview: boolean;
}) {
  return (
    <div className="flex shrink-0 items-center gap-1">
      <span className="inline-flex items-center justify-center rounded-full bg-accent px-2.5 py-1 font-mono text-xs font-semibold text-accent-foreground tabular-nums">
        {item.musicalKey ?? "-"}
      </span>
      <SongBpmBadge bpm={item.bpm} />
      {hasPreview ? (
        <button
          type="button"
          onClick={onTogglePreview}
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
    </div>
  );
}

function MediaFrame({
  item,
}: {
  item: EventScheduleSong;
}) {
  const preview = parseMediaUrl(item.versionUrl);
  if (!preview) return null;
  return preview.provider === "youtube" ? (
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
  );
}

export function EventSchedule({
  ministers,
  songs,
}: {
  ministers: EventScheduleMinister[];
  songs: EventScheduleSong[];
}) {
  const [previewId, setPreviewId] = useState<string | null>(null);
  const numbered = songs.filter((item) => item.category === "numbered");
  const specials = SPECIAL_CATEGORIES.map((category) => ({
    category,
    item: songs.find((song) => song.category === category) ?? null,
  })).filter((entry) => entry.item !== null);

  return (
    <>
      {ministers.length > 0 ? (
        <section aria-label="Equipe" className="space-y-3">
          <div className="flex items-center gap-2">
            <h2 className="section-title flex items-center gap-2">
              <Users className="size-4 text-primary" aria-hidden="true" />
              Equipe e atribuições
            </h2>
          </div>
          <div className="surface divide-y divide-border px-4 sm:px-5">
            {ministers.map((minister) => (
              <div
                key={`${minister.name}-${minister.assignment}`}
                className="flex min-h-14 items-center justify-between gap-3 py-3.5"
              >
                <p className="truncate text-sm font-medium">{minister.name}</p>
                <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                  <span className="rounded-full bg-secondary px-2.5 py-1 text-xs text-muted-foreground">
                    {minister.assignment}
                  </span>
                  {minister.isMinister ? <MinisterBadge /> : null}
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section aria-label="Programação" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="section-title flex items-center gap-2">
            <Music2 className="size-4 text-primary" aria-hidden="true" />
            Programação
          </h2>
          <span className="chip font-mono tabular-nums">{songs.length}</span>
        </div>

        {numbered.length === 0 && specials.length === 0 ? (
          <div className="surface px-4 py-6 text-center">
            <p className="text-sm text-muted-foreground">
              Sem músicas definidas.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {numbered.length > 0 ? (
              <div className="surface divide-y divide-border px-4 sm:px-5">
                {numbered.map((item) => {
                  const previewOpen = previewId === item.id;
                  const hasPreview = Boolean(parseMediaUrl(item.versionUrl));
                  return (
                    <div key={item.id} className="py-3.5">
                      <div className="flex min-h-10 items-center justify-between gap-3">
                        <div className="flex min-w-0 items-baseline gap-3">
                          <span className="w-5 shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
                            {item.position ?? "-"}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-[15px] font-medium">
                              {item.title}
                            </p>
                            <SongMeta item={item} />
                          </div>
                        </div>
                        <SongActions
                          item={item}
                          previewOpen={previewOpen}
                          hasPreview={hasPreview}
                          onTogglePreview={() =>
                            setPreviewId(previewOpen ? null : item.id)
                          }
                        />
                      </div>
                      {previewOpen ? (
                        <div className="mt-2 sm:pl-8">
                          <MediaFrame item={item} />
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            ) : null}

            {specials.length > 0 ? (
              <div className="surface divide-y divide-border px-4 sm:px-5">
                {specials.map(({ category, item }) => {
                  if (!item) return null;
                  const previewOpen = previewId === item.id;
                  const hasPreview = Boolean(parseMediaUrl(item.versionUrl));
                  return (
                    <div key={item.id} className="py-3.5">
                      <div className="flex min-h-10 items-center justify-between gap-3">
                        <div className="flex min-w-0 items-baseline gap-3">
                          <span className="w-16 shrink-0 text-[10px] leading-tight font-semibold tracking-wide text-primary uppercase">
                            {SETLIST_CATEGORY_LABELS[category]}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-[15px] font-medium">
                              {item.title}
                            </p>
                            <SongMeta item={item} />
                          </div>
                        </div>
                        <SongActions
                          item={item}
                          previewOpen={previewOpen}
                          hasPreview={hasPreview}
                          onTogglePreview={() =>
                            setPreviewId(previewOpen ? null : item.id)
                          }
                        />
                      </div>
                      {previewOpen ? (
                        <div className="mt-2 sm:pl-20">
                          <MediaFrame item={item} />
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            ) : null}
          </div>
        )}
      </section>
    </>
  );
}
