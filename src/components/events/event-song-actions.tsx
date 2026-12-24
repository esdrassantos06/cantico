"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { deleteEventSongAction } from "@/app/eventos/actions";

interface EventSongActionsProps {
  eventId: string;
  eventSongId: string;
}

export function EventSongActions({
  eventId,
  eventSongId,
}: EventSongActionsProps) {
  const [pending, setPending] = useState(false);

  async function remove() {
    setPending(true);
    await deleteEventSongAction({ eventId, eventSongId });
    setPending(false);
  }

  return (
    <button
      type="button"
      onClick={() => void remove()}
      disabled={pending}
      aria-label="Remover música do setlist"
      className="inline-flex items-center justify-center size-11 rounded-full text-destructive hover:bg-destructive/10 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
    >
      <Trash2 className="size-4" aria-hidden="true" />
    </button>
  );
}
