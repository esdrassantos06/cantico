"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Clock, X } from "lucide-react";
import { toast } from "sonner";
import {
  approveEventSetlistAction,
  rejectEventSetlistAction,
} from "@/app/eventos/actions";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

export function EventSetlistReviewPanel({
  eventId,
  requestedByName,
  requestedAt,
  canReview,
}: {
  eventId: string;
  requestedByName: string;
  requestedAt: string;
  canReview: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [rejectOpen, setRejectOpen] = useState(false);
  const formattedDate = new Intl.DateTimeFormat("pt-PT", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(requestedAt));

  function approve() {
    if (pending) return;
    startTransition(async () => {
      const result = await approveEventSetlistAction({ eventId });
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(result.success ?? "Alterações aceites.");
      router.refresh();
    });
  }

  function reject() {
    if (pending) return;
    startTransition(async () => {
      const result = await rejectEventSetlistAction({ eventId });
      if (result.error) {
        toast.error(result.error);
        return;
      }
      setRejectOpen(false);
      toast.success(result.success ?? "Alterações rejeitadas.");
      router.refresh();
    });
  }

  return (
    <section
      aria-label="Alterações ao setlist pendentes"
      className="rounded-2xl border border-warning/30 bg-warning/8 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-warning/15 text-warning"
            aria-hidden="true"
          >
            <Clock className="size-4.5" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold">
              Alterações ao setlist pendentes
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {canReview
                ? `${requestedByName} pediu alterações ao setlist em ${formattedDate}. Aceite ou rejeite antes de publicar.`
                : `As suas alterações ao setlist ficam pendentes até um líder, administrador ou admin master aceitar. Pedidas em ${formattedDate}.`}
            </p>
          </div>
        </div>
        {canReview ? (
          <div className="flex shrink-0 flex-wrap gap-2">
            <button
              type="button"
              onClick={approve}
              disabled={pending}
              className="btn btn-primary btn-sm"
            >
              <Check className="size-3.5" aria-hidden="true" />
              {pending ? "A processar..." : "Aceitar alterações"}
            </button>
            <button
              type="button"
              onClick={() => setRejectOpen(true)}
              disabled={pending}
              className="btn btn-outline btn-sm text-destructive"
            >
              <X className="size-3.5" aria-hidden="true" />
              Rejeitar
            </button>
          </div>
        ) : null}
      </div>
      <ConfirmDialog
        open={rejectOpen}
        onOpenChange={setRejectOpen}
        title="Rejeitar alterações ao setlist?"
        description="O setlist volta ao estado aprovado antes das alterações pedidas. Esta ação não pode ser anulada."
        confirmLabel="Rejeitar alterações"
        pendingLabel="A rejeitar..."
        onConfirm={reject}
        pending={pending}
      />
    </section>
  );
}
