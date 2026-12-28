"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  clearSongSuggestionsAction,
  deleteSongSuggestionAction,
} from "@/app/home/actions";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

export function DeleteSuggestionButton({
  suggestionId,
  title,
}: {
  suggestionId: string;
  title: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleDelete() {
    if (pending) return;
    startTransition(async () => {
      const result = await deleteSongSuggestionAction({ suggestionId });
      if (result.error) {
        toast.error(result.error);
        return;
      }
      setOpen(false);
      toast.success("Sugestão apagada.");
      router.refresh();
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={pending}
        aria-label={`Apagar sugestão ${title}`}
        title="Apagar sugestão"
        className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-destructive transition-colors hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Trash2 className="size-4" aria-hidden="true" />
      </button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Apagar sugestão?"
        description={
          <p>
            A sugestão{" "}
            <span className="font-medium text-foreground">{title}</span> será
            apagada para toda a organização. Esta ação não pode ser anulada.
          </p>
        }
        confirmLabel="Apagar sugestão"
        pendingLabel="A apagar..."
        onConfirm={handleDelete}
        pending={pending}
      />
    </>
  );
}

export function ClearSuggestionsButton({ total }: { total: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleClear() {
    if (pending) return;
    startTransition(async () => {
      const result = await clearSongSuggestionsAction();
      if (result.error) {
        toast.error(result.error);
        return;
      }
      setOpen(false);
      toast.success("Todas as sugestões foram apagadas.");
      router.refresh();
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={pending}
        aria-label="Apagar todas as sugestões"
        className="btn btn-outline btn-sm text-destructive hover:bg-destructive/10 hover:text-destructive"
      >
        <Trash2 className="size-3.5" aria-hidden="true" />
        {pending ? "A apagar..." : "Apagar todas"}
      </button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Apagar todas as sugestões?"
        description={
          <p>
            {total === 1
              ? "A sugestão desta organização será apagada."
              : `As ${total} sugestões desta organização serão apagadas.`}{" "}
            Esta ação não pode ser anulada.
          </p>
        }
        confirmLabel="Apagar todas"
        pendingLabel="A apagar..."
        onConfirm={handleClear}
        pending={pending}
      />
    </>
  );
}
