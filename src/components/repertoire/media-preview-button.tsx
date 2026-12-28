"use client";

import { useState } from "react";
import { ExternalLink, Play } from "lucide-react";
import { parseMediaUrl } from "@/lib/repertoire/media";

export function MediaPreviewButton({
  url,
  title,
}: {
  url: string;
  title: string;
}) {
  const [open, setOpen] = useState(false);
  const preview = parseMediaUrl(url);
  if (!preview) return null;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          aria-expanded={open}
          className="inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-xs font-medium text-primary transition-colors hover:bg-background"
        >
          <Play className="size-3.5" aria-hidden="true" />
          {open ? "Fechar preview" : "Ouvir aqui"}
        </button>
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
        >
          Abrir original
          <ExternalLink className="size-3.5" aria-hidden="true" />
        </a>
      </div>
      {open ? (
        preview.provider === "youtube" ? (
          <iframe
            src={preview.embedUrl}
            title={`Preview YouTube de ${title}`}
            className="aspect-video w-full rounded-xl border border-border"
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <iframe
            src={preview.embedUrl}
            title={`Preview Spotify de ${title}`}
            className="h-24 w-full rounded-xl border border-border"
            allow="encrypted-media; clipboard-write; fullscreen; picture-in-picture"
            loading="lazy"
          />
        )
      ) : null}
    </div>
  );
}
