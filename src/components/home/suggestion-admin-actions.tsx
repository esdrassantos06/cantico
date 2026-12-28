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
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-destructive transition-colors hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Trash2 className="size-4" aria-hidden="true" />
      </button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Apagar sugestão?"
        description={
          <p>
            A sugestão <span className="font-medium text-foreground">{title}</span>{" "}
            será removida da lista.
          </p>
        }
        confirmLabel="Apagar"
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
      toast.success("Sugestões limpas.");
      router.refresh();
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={pending}
        className="btn btn-outline btn-sm text-destructive"
      >
        <Trash2 className="size-3.5" aria-hidden="true" />
        {pending ? "A limpar..." : "Limpar todas"}
      </button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Limpar todas as sugestões?"
        description={
          <p>
            Serão removidas {total}{" "}
            {total === 1 ? "sugestão" : "sugestões"} desta organização. Esta ação
            não pode ser anulada.
          </p>
        }
        confirmLabel="Limpar todas"
        pendingLabel="A limpar..."
        onConfirm={handleClear}
        pending={pending}
      />
    </>
  );
}
