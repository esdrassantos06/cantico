"use client";

import { useState } from "react";
import { AddExistingSongForm } from "@/components/events/add-existing-song-form";
import { AddNewExternalSongForm } from "@/components/events/add-new-external-song-form";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import type { SongWithVersions } from "@/lib/repertoire/types";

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
    <div className="space-y-5">
      <SegmentedTabs
        idBase="event-song-mode"
        ariaLabel="Adicionar música ao setlist"
        layoutId="add-song-mode-pill"
        value={mode}
        onValueChange={(nextMode) =>
          setMode(nextMode as "existing" | "new")
        }
        items={[
          { value: "existing", label: "Do repertório" },
          { value: "new", label: "Nova música externa" },
        ]}
        className="grid w-full grid-cols-2 gap-1 rounded-xl bg-secondary p-1 sm:inline-grid sm:w-auto"
      />

      <div
        key={mode}
        id="event-song-mode-panel"
        role="tabpanel"
        aria-labelledby={`event-song-mode-tab-${mode}`}
        className="tab-panel-enter"
      >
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
    </div>
  );
}
