import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { EventsPageSkeleton } from "@/components/ui/skeletons";
import { requireUser } from "@/lib/auth/session";
import { formatEventDate } from "@/lib/events/policy";
import { getEventsList } from "@/lib/events/queries";

export const metadata: Metadata = { title: "Eventos" };

async function EventsContent() {
  const user = await requireUser();
  const events = await getEventsList();

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3 pb-4 border-b border-border">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.03em]">Eventos</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Cultos, ensaios e escalas da igreja.
          </p>
        </div>
        {user.role === "admin" ? (
          <Link
            href="/eventos/novo"
            className="inline-flex items-center gap-1.5 rounded-full bg-foreground text-background px-4 text-xs font-medium min-h-11 hover:opacity-90 transition-opacity shrink-0"
          >
            <Plus className="size-4" aria-hidden="true" />
            Novo evento
          </Link>
        ) : null}
      </div>

      {events.length === 0 ? (
        <div className="py-12 text-center space-y-1">
          <p className="text-sm font-medium">Nenhum evento criado ainda</p>
          <p className="text-xs text-muted-foreground">
            {user.role === "admin"
              ? "Crie o primeiro evento para montar a escala e o setlist."
              : "Os eventos publicados pelos administradores aparecerão aqui."}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-border">
          {events.map((item) => (
            <Link
              key={item.id}
              href={`/eventos/${item.id}`}
              className="flex items-center justify-between gap-3 py-3.5 min-h-14 hover:opacity-80 transition-opacity"
            >
              <div className="min-w-0">
                <p className="text-[15px] font-medium truncate">{item.name}</p>
                <p className="text-xs text-muted-foreground font-mono tabular-nums mt-0.5">
                  {formatEventDate(item.eventDate)}
                  {item.startTime ? ` · ${item.startTime}` : ""}
                  {item.responsibleName ? ` · Resp. ${item.responsibleName}` : ""}
                </p>
              </div>
              <span
                className={
                  item.status === "finalized"
                    ? "text-xs font-medium text-primary shrink-0"
                    : "text-xs text-muted-foreground shrink-0"
                }
              >
                {item.status === "finalized" ? "Publicado" : "Rascunho"}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function EventsPage() {
  return (
    <AppShell>
      <Suspense fallback={<EventsPageSkeleton />}>
        <EventsContent />
      </Suspense>
    </AppShell>
  );
}
