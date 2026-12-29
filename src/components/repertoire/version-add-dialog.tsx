"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import { VersionAddForm } from "@/components/repertoire/version-add-form";

export function VersionAddDialog({ songId }: { songId: string }) {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleCancel(event: Event) {
      event.preventDefault();
      setOpen(false);
    }

    function handleClick(event: MouseEvent) {
      if (event.target === dialog) setOpen(false);
    }

    dialog.addEventListener("cancel", handleCancel);
    dialog.addEventListener("click", handleClick);
    return () => {
      dialog.removeEventListener("cancel", handleCancel);
      dialog.removeEventListener("click", handleClick);
      document.body.style.overflow = previousOverflow;
      if (dialog.open) dialog.close();
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn btn-primary btn-sm"
      >
        <Plus className="size-3.5" aria-hidden="true" />
        Adicionar versão
      </button>
      {open ? (
        <dialog
          ref={dialogRef}
          aria-labelledby={titleId}
          aria-modal="true"
          className="confirm-dialog m-auto w-[calc(100%-2rem)] max-w-2xl rounded-2xl border border-border bg-card p-0 text-card-foreground shadow-2xl outline-none backdrop:bg-foreground/40"
        >
          <div className="max-h-[90dvh] overflow-y-auto p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 space-y-1.5">
                <h2
                  id={titleId}
                  className="text-lg leading-tight font-semibold tracking-[-0.02em]"
                >
                  Adicionar versão
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Preencha os dados da nova versão. As versões existentes não
                  são alteradas.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fechar"
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
            <div className="mt-5">
              <VersionAddForm
                songId={songId}
                onSuccess={() => setOpen(false)}
              />
            </div>
          </div>
        </dialog>
      ) : null}
    </>
  );
}
