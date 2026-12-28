"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarCheck, CalendarX2, UserX } from "lucide-react";
import { toast } from "sonner";
import { setEventAvailabilityAction } from "@/app/eventos/actions";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { formatEventDate } from "@/lib/events/policy";

export type AvailabilityState = "available" | "unavailable" | "substituted";

export function EventAvailabilityPanel({
  eventId,
  eventName,
  eventDate,
  state,
}: {
  eventId: string;
  eventName: string;
  eventDate: string;
  state: AvailabilityState;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [confirmOpen, setConfirmOpen] = useState(false);

  function submit(available: boolean) {
    if (pending) return;
    startTransition(async () => {
      const result = await setEventAvailabilityAction({ eventId, available });
      if (result.error) {
        toast.error(result.error);
        return;
      }
      setConfirmOpen(false);
      toast.success(result.success ?? "Disponibilidade atualizada.");
      router.refresh();
    });
  }

  if (state === "substituted") {
    return (
      <section
        aria-label="A tua disponibilidade"
        className="surface flex items-start gap-3 p-4 sm:p-5"
      >
        <span
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-muted-foreground"
          aria-hidden="true"
        >
          <UserX className="size-4.5" />
        </span>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold">
            Foste substituído neste evento
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            A tua indisponibilidade para {eventName}, em{" "}
            {formatEventDate(eventDate)}, foi resolvida com uma substituição. Já
            não podes voltar a marcar disponibilidade para este evento.
          </p>
        </div>
      </section>
    );
  }

  if (state === "unavailable") {
    return (
      <section
        aria-label="A tua disponibilidade"
        className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-destructive/25 bg-destructive/4 p-4 sm:p-5"
      >
        <div className="flex min-w-0 items-start gap-3">
          <span
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive"
            aria-hidden="true"
          >
            <CalendarX2 className="size-4.5" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold">
              Estás marcado como indisponível
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Os administradores foram avisados e podem substituir-te em{" "}
              {eventName}, {formatEventDate(eventDate)}. Enquanto não fores
              substituído, podes voltar a marcar disponibilidade.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => submit(true)}
          disabled={pending}
          className="btn btn-secondary btn-sm shrink-0"
        >
          <CalendarCheck className="size-3.5" aria-hidden="true" />
          {pending ? "A atualizar..." : "Voltar a estar disponível"}
        </button>
      </section>
    );
  }

  return (
    <>
      <section
        aria-label="A tua disponibilidade"
        className="surface flex flex-wrap items-start justify-between gap-3 p-4 sm:p-5"
      >
        <div className="flex min-w-0 items-start gap-3">
          <span
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground"
            aria-hidden="true"
          >
            <CalendarCheck className="size-4.5" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold">A tua disponibilidade</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Estás escalado para {eventName}, em {formatEventDate(eventDate)}.
              Se não puderes comparecer, avisa a equipa.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          disabled={pending}
          className="btn btn-outline btn-sm shrink-0"
        >
          <CalendarX2 className="size-3.5" aria-hidden="true" />
          Marcar indisponível
        </button>
      </section>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Marcar indisponibilidade?"
        description={`Vais ficar assinalado como indisponível para ${eventName}, em ${formatEventDate(eventDate)}. Os administradores recebem uma notificação e podem substituir-te.`}
        confirmLabel="Marcar indisponível"
        pendingLabel="A registar..."
        cancelLabel="Manter disponível"
        onConfirm={() => submit(false)}
        pending={pending}
        icon={<CalendarX2 className="size-4.5" aria-hidden="true" />}
      />
    </>
  );
}
