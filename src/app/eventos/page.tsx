import { Suspense } from "react";
import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import { buildOrganizationPageMetadata } from "@/lib/organization-metadata";
import Link from "next/link";
import { CalendarDays, Plus } from "lucide-react";
import { EventListRow } from "@/components/events/event-list-row";
import { AppShell } from "@/components/layout/app-shell";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { EventsPageSkeleton } from "@/components/ui/skeletons";
import { requireModule } from "@/lib/auth/session";
import { parseServerEnv } from "@/lib/env";
import { orderAgendaEvents } from "@/lib/events/agenda";
import { getEventsList } from "@/lib/events/queries";
import {
  buildPaginationHref,
  paginate,
  parsePageParam,
} from "@/lib/pagination";

export async function generateMetadata(): Promise<Metadata> {
  return buildOrganizationPageMetadata(
    "Eventos",
    "Organize cultos e eventos com setlists, escalas e equipas de ministros.",
  );
}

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

  const user = await requireModule("events");
  const { APP_TIMEZONE } = parseServerEnv();
  const todayKey = new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const canManage =
    user.role === "master" || user.role === "admin" || user.role === "leader";
  const events = await getEventsList({
    organizationId: user.organizationId,
    suborganizationId: user.isSuborganization
      ? user.activeOrganizationId
      : null,
    publishedOnly: !canManage,
    userId: user.id,
  });
  const orderedEvents = orderAgendaEvents(events, todayKey);
  const result = paginate(orderedEvents, page, PAGE_SIZE);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Eventos"
        description="Cultos, reuniões e eventos da organização, com escalas e setlists."
        actions={
          canManage ? (
            <Link
              href="/eventos/novo"
              prefetch
              className="btn btn-primary btn-sm"
            >
              <Plus className="size-4" aria-hidden="true" />
              Novo evento
            </Link>
          ) : undefined
        }
      />

      {events.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title={
            canManage ? "Ainda sem eventos" : "Ainda sem eventos publicados"
          }
          description={
            canManage
              ? "Crie o primeiro evento para definir data, equipa e setlist."
              : "Quando um líder ou administrador publicar um evento, ele aparece aqui."
          }
          action={
            canManage ? (
              <Link
                href="/eventos/novo"
                prefetch
                className="btn btn-brand btn-sm"
              >
                <Plus className="size-4" aria-hidden="true" />
                Criar evento
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="surface divide-y divide-border overflow-hidden">
            {result.items.map((item) => (
              <EventListRow
                key={item.id}
                item={item}
                todayKey={todayKey}
                isAdmin={canManage}
              />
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

export const instant = false;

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
