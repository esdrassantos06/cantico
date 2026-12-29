"use client";

import { useState, type ReactNode } from "react";
import { ExternalLink, Play } from "lucide-react";
import { MediaFrame } from "@/components/media/media-frame";
import { parseMediaUrl } from "@/lib/repertoire/media";

export function MediaPreviewButton({
  url,
  title,
  leadingAction,
}: {
  url: string;
  title: string;
  leadingAction?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const preview = parseMediaUrl(url);
  if (!preview) return null;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5">
        {leadingAction}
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
      {open ? <MediaFrame url={url} title={title} /> : null}
    </div>
  );
}
