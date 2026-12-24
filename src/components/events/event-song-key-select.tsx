"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { updateEventSongKeyAction } from "@/app/eventos/actions";
import { MUSICAL_KEYS } from "@/lib/repertoire/policy";

interface EventSongKeySelectProps {
  eventSongId: string;
  musicalKey: string | null;
}

export function EventSongKeySelect({
  eventSongId,
  musicalKey,
}: EventSongKeySelectProps) {
  const [value, setValue] = useState(musicalKey ?? "");
  const [pending, setPending] = useState(false);

  async function handleChange(nextValue: string) {
    const previous = value;
    setValue(nextValue);
    setPending(true);
    const result = await updateEventSongKeyAction({
      eventSongId,
      musicalKey: nextValue,
    });
    setPending(false);
    if (result?.error) setValue(previous);
  }

  return (
    <div className="relative inline-flex items-center">
      <select
        aria-label="Tom da música neste evento"
        value={value}
        disabled={pending}
        onChange={(event) => void handleChange(event.target.value)}
        className="h-9 appearance-none rounded-lg border border-input bg-background pl-3 pr-8 text-xs font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
      >
        <option value="" disabled>
          Tom
        </option>
        {MUSICAL_KEYS.map((key) => (
          <option key={key} value={key}>
            {key}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-2.5 size-3.5 text-muted-foreground"
        aria-hidden="true"
      />
    </div>
  );
}
