import { Suspense } from "react";
import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { History } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { EventSchedule } from "@/components/events/event-schedule";
import { MeetingSummary } from "@/components/events/meeting-summary";
import { PageHeader } from "@/components/ui/page-header";
import { EventDetailPageSkeleton } from "@/components/ui/skeletons";
import { requireModule } from "@/lib/auth/session";
import { formatEventDate } from "@/lib/events/policy";
import { getEventDetail } from "@/lib/events/queries";
import { buildOrganizationPageMetadata } from "@/lib/organization-metadata";

export async function generateMetadata(): Promise<Metadata> {
  return buildOrganizationPageMetadata(
    "Evento do histórico",
    "Detalhes preservados de um evento finalizado, com equipa e setlist.",
  );
}

export const instant = false;

async function HistoryDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <HistoryDetailView id={id} />;
}

async function HistoryDetailView({ id }: { id: string }) {
  "use cache: private";
  cacheLife("minutes");

  const user = await requireModule("history");
  const event = await getEventDetail(
    id,
    user.organizationId,
    user.isSuborganization ? user.activeOrganizationId : null,
  );
  if (!event || event.status !== "finalized") notFound();

  return (
    <div className="space-y-8">
      <PageHeader
        back={{ href: "/historico", label: "Histórico" }}
        badge={
          <span className="chip bg-accent text-accent-foreground">
            <History className="size-3.5" aria-hidden="true" />
            Snapshot imutável
          </span>
        }
        title={event.name}
        meta={
          <p className="font-mono text-sm text-muted-foreground tabular-nums">
            {formatEventDate(event.eventDate)}
            {event.startTime ? ` · ${event.startTime}` : ""}
            {event.responsibleName ? ` · Resp. ${event.responsibleName}` : ""}
          </p>
        }
      />
      {event.meetingSummary.length > 0 ? (
        <MeetingSummary blocks={event.meetingSummary} />
      ) : null}
      <EventSchedule ministers={event.ministers} songs={event.songs} />
    </div>
  );
}

export default function HistoryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <AppShell>
      <Suspense fallback={<EventDetailPageSkeleton />}>
        <HistoryDetailContent params={params} />
      </Suspense>
    </AppShell>
  );
}
