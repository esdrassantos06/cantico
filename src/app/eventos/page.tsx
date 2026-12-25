import { Suspense } from "react";
import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/metadata";
import Link from "next/link";
import { CalendarDays, ChevronRight, Plus } from "lucide-react";
import { EscaladoBadge, MinisterBadge } from "@/components/events/assignment-badges";
import { AppShell } from "@/components/layout/app-shell";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { EventsPageSkeleton } from "@/components/ui/skeletons";
import { requireUser } from "@/lib/auth/session";
import { formatEventDate } from "@/lib/events/policy";
import { getEventsList } from "@/lib/events/queries";
import { buildPaginationHref, paginate, parsePageParam } from "@/lib/pagination";

export const metadata: Metadata = buildPageMetadata(
  "Eventos",
  "Organize cultos e eventos com setlists, escalas e equipes de ministros.",
);

const PAGE_SIZE = 20;

async function EventsContent({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { page } = await searchParams;
  return <EventsView page={parsePageParam(page)} />;
}

async function EventsView({ page }: { page: number }) {
  "use cache: private";
  cacheLife("minutes");

  const user = await requireUser();
  const events = await getEventsList({
    publishedOnly: user.role !== "admin",
    userId: user.id,
  });
  const result = paginate(events, page, PAGE_SIZE);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Eventos"
        description="Cultos, ensaios e escalas da igreja."
        actions={
          user.role === "admin" ? (
            <Link href="/eventos/novo" prefetch className="btn btn-primary btn-sm">
              <Plus className="size-4" aria-hidden="true" />
              Novo evento
            </Link>
          ) : undefined
        }
      />

      {events.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="Nenhum evento criado ainda"
          description={
            user.role === "admin"
              ? "Crie o primeiro evento para montar a escala e o setlist."
              : "Os eventos publicados pelos administradores aparecerão aqui."
          }
          action={
            user.role === "admin" ? (
              <Link href="/eventos/novo" prefetch className="btn btn-brand btn-sm">
                <Plus className="size-4" aria-hidden="true" />
                Criar evento
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="stagger-enter surface divide-y divide-border overflow-hidden">
            {result.items.map((item) => (
              <Link
                key={item.id}
                href={`/eventos/${item.id}`}
                prefetch
                className="flex min-h-16 items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-secondary/50 sm:px-5"
              >
                <div className="min-w-0 space-y-1">
                  <p className="truncate text-[15px] font-medium">{item.name}</p>
                  <p className="truncate font-mono text-xs text-muted-foreground tabular-nums">
                    {formatEventDate(item.eventDate)}
                    {item.startTime ? ` · ${item.startTime}` : ""}
                    {item.responsibleName ? ` · Resp. ${item.responsibleName}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <div className="flex flex-wrap items-center justify-end gap-1.5">
                    {item.assignment ? (
                      <EscaladoBadge assignment={item.assignment} />
                    ) : null}
                    {item.assignment && item.isMinister ? (
                      <MinisterBadge />
                    ) : null}
                    {!item.assignment || user.role === "admin" ? (
                      <span
                        className={
                          item.status === "finalized"
                            ? "chip bg-accent text-accent-foreground"
                            : "chip"
                        }
                      >
                        {item.status === "finalized"
                          ? "Publicado"
                          : "Rascunho"}
                      </span>
                    ) : null}
                  </div>
                  <ChevronRight
                    className="size-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            ))}
          </div>
          <Pagination
            page={result.page}
            totalPages={result.totalPages}
            totalItems={result.totalItems}
            itemLabel="eventos"
            previousHref={buildPaginationHref("/eventos", result.page - 1)}
            nextHref={buildPaginationHref("/eventos", result.page + 1)}
          />
        </div>
      )}
    </div>
  );
}

export default function EventsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  return (
    <AppShell>
      <Suspense fallback={<EventsPageSkeleton />}>
        <EventsContent searchParams={searchParams} />
      </Suspense>
    </AppShell>
  );
}
