"use client";

import { useState, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteSongAction } from "@/app/repertorio/actions";

export function DeleteSongForm({ songId }: { songId: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    const result = await deleteSongAction(new FormData(event.currentTarget));
    setPending(false);
    if (result.error) {
      toast.error(result.error);
      return;
    }
    toast.success(result.success ?? "Música eliminada.");
    router.push("/repertorio");
    router.refresh();
  }

  return (
    <form noValidate onSubmit={handleSubmit}>
      <input type="hidden" name="songId" value={songId} />
      <button
        type="submit"
        disabled={pending}
        className="btn btn-danger btn-sm"
      >
        <Trash2 className="size-3.5" aria-hidden="true" />
        {pending ? "A eliminar..." : "Eliminar música"}
      </button>
    </form>
  );
}
