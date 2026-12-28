"use client";

import { useState } from "react";
import { toast } from "sonner";
import { updateEventSongKeyAction } from "@/app/eventos/actions";
import { MUSICAL_KEYS } from "@/lib/repertoire/policy";

interface EventSongKeySelectProps {
  eventSongId: string;
  songTitle: string;
  musicalKey: string | null;
}

export function EventSongKeySelect({
  eventSongId,
  songTitle,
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
    if (result?.error) {
      toast.error(result.error);
      setValue(previous);
      return;
    }
    toast.success("Tom atualizado.", { duration: 1500 });
  }

  return (
    <select
      aria-label={`Tom de ${songTitle} neste evento`}
      value={value}
      disabled={pending}
      onChange={(event) => void handleChange(event.target.value)}
      className="h-11 w-18 appearance-none rounded-lg border border-input bg-background pl-2.5 font-mono text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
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
  );
}
