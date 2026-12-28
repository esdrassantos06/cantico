"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Plus, X } from "lucide-react";
import { OrganizationCreateForm } from "@/components/admin/organization-create-form";

export function OrganizationCreateDialog() {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      requestAnimationFrame(() => {
        dialog.querySelector<HTMLElement>('input[name="name"]')?.focus();
      });
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    function handleCancel(event: Event) {
      event.preventDefault();
      if (!pending) setOpen(false);
    }

    function handleClick(event: MouseEvent) {
      if (event.target === dialog && !pending) setOpen(false);
    }

    dialog.addEventListener("cancel", handleCancel);
    dialog.addEventListener("click", handleClick);
    return () => {
      dialog.removeEventListener("cancel", handleCancel);
      dialog.removeEventListener("click", handleClick);
    };
  }, [pending]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn btn-primary btn-sm"
      >
        <Plus className="size-3.5" aria-hidden="true" />
        Nova organização
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        aria-modal="true"
        className="confirm-dialog m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-border bg-card p-0 text-card-foreground shadow-2xl outline-none backdrop:bg-foreground/30 backdrop:backdrop-blur-[2px]"
      >
        <div className="space-y-5 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-3">
              <span
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground"
                aria-hidden="true"
              >
                <Building2 className="size-4.5" />
              </span>
              <div className="min-w-0 space-y-1.5">
                <h2
                  id={titleId}
                  className="text-lg leading-tight font-semibold tracking-[-0.02em] text-balance"
                >
                  Nova organização principal
                </h2>
                <p
                  id={descriptionId}
                  className="text-sm leading-relaxed text-muted-foreground"
                >
                  Cria uma igreja, banda ou projeto. A organização fica logo
                  disponível na lista, no seletor e nas configurações.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              disabled={pending}
              aria-label="Fechar"
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>

          <OrganizationCreateForm
            showHint={false}
            onPendingChange={setPending}
            onCreated={() => {
              setOpen(false);
              router.refresh();
            }}
          />

          <div className="flex justify-end border-t border-border pt-4">
            <button
              type="button"
              onClick={() => setOpen(false)}
              disabled={pending}
              className="btn btn-secondary btn-sm"
            >
              Cancelar
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
