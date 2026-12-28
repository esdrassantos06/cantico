"use client";

import { useState } from "react";
import { toast } from "sonner";
import { updateEventSongKeyAction } from "@/app/eventos/actions";
import { SelectMenu } from "@/components/ui/select-menu";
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
    toast.success(result?.success ?? "Tom atualizado.", { duration: 1500 });
  }

  return (
    <SelectMenu
      value={value}
      onValueChange={(next) => void handleChange(next)}
      disabled={pending}
      ariaLabel={`Tom de ${songTitle} neste evento`}
      placeholder="Tom"
      className="w-20 font-mono"
      options={MUSICAL_KEYS.map((key) => ({ value: key, label: key }))}
    />
  );
}
