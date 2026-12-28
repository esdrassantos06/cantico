"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteEventSongAction } from "@/app/eventos/actions";

interface EventSongActionsProps {
  eventId: string;
  eventSongId: string;
  songTitle: string;
}

export function EventSongActions({
  eventId,
  eventSongId,
  songTitle,
}: EventSongActionsProps) {
  const [pending, setPending] = useState(false);

  async function remove() {
    setPending(true);
    const result = await deleteEventSongAction({ eventId, eventSongId });
    setPending(false);
    if (result?.error) toast.error(result.error);
    else toast.success(result?.success ?? "Música removida do setlist.");
  }

  return (
    <button
      type="button"
      onClick={() => void remove()}
      disabled={pending}
      aria-label={`Remover ${songTitle} do setlist`}
      className="inline-flex size-11 items-center justify-center rounded-full text-destructive transition-colors hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <Trash2 className="size-4" aria-hidden="true" />
    </button>
  );
}
