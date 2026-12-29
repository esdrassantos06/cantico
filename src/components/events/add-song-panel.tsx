"use client";

import { useState } from "react";
import { AddExistingSongForm } from "@/components/events/add-existing-song-form";
import { AddNewExternalSongForm } from "@/components/events/add-new-external-song-form";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import type { SongWithVersions } from "@/lib/repertoire/types";

type AddSongMode = "official" | "external" | "new";

interface AddSongPanelProps {
  eventId: string;
  officialSongs: SongWithVersions[];
  externalSongs: SongWithVersions[];
  preferredKeys: Record<string, string>;
}

export function AddSongPanel({
  eventId,
  officialSongs,
  externalSongs,
  preferredKeys,
}: AddSongPanelProps) {
  const [mode, setMode] = useState<AddSongMode>("official");

  const songs = mode === "official" ? officialSongs : externalSongs;
  const emptyMessage =
    mode === "official"
      ? "Nenhuma música oficial no repertório."
      : "Nenhuma música externa registada. Use Criar nova para adicionar uma.";

  return (
    <div className="space-y-5">
      <SegmentedTabs
        idBase="event-song-mode"
        ariaLabel="Adicionar música ao setlist"
        layoutId="add-song-mode-pill"
        value={mode}
        onValueChange={(nextMode) => setMode(nextMode as AddSongMode)}
        items={[
          { value: "official", label: "Oficial" },
          { value: "external", label: "Externa" },
          { value: "new", label: "Criar nova" },
        ]}
        className="grid w-full grid-cols-3 gap-1 rounded-xl bg-secondary p-1 sm:inline-grid sm:w-auto"
      />

      <div
        key={mode}
        id="event-song-mode-panel"
        role="tabpanel"
        aria-labelledby={`event-song-mode-tab-${mode}`}
        className="tab-panel-enter"
      >
        {mode === "new" ? (
          <AddNewExternalSongForm eventId={eventId} />
        ) : (
          <AddExistingSongForm
            eventId={eventId}
            songs={songs}
            preferredKeys={preferredKeys}
            emptyMessage={emptyMessage}
          />
        )}
      </div>
    </div>
  );
}
