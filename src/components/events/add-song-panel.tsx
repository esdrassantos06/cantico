"use client";

import { useState } from "react";
import { AddExistingSongForm } from "@/components/events/add-existing-song-form";
import { AddNewExternalSongForm } from "@/components/events/add-new-external-song-form";
import type { SongWithVersions } from "@/lib/repertoire/types";
import { cn } from "@/lib/utils";

interface AddSongPanelProps {
  eventId: string;
  songs: SongWithVersions[];
  preferredKeys: Record<string, string>;
}

export function AddSongPanel({
  eventId,
  songs,
  preferredKeys,
}: AddSongPanelProps) {
  const [mode, setMode] = useState<"existing" | "new">("existing");

  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label="Adicionar música ao setlist"
        className="inline-flex rounded-full bg-secondary p-1 h-11"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "existing"}
          onClick={() => setMode("existing")}
          className={cn(
            "px-4 rounded-full text-xs font-medium transition-colors",
            mode === "existing"
              ? "bg-background text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          Do repertório
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "new"}
          onClick={() => setMode("new")}
          className={cn(
            "px-4 rounded-full text-xs font-medium transition-colors",
            mode === "new"
              ? "bg-background text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          Nova música externa
        </button>
      </div>

      {mode === "existing" ? (
        <AddExistingSongForm
          eventId={eventId}
          songs={songs}
          preferredKeys={preferredKeys}
        />
      ) : (
        <AddNewExternalSongForm eventId={eventId} />
      )}
    </div>
  );
}
