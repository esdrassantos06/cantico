import { Suspense } from "react";
import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { EventForm } from "@/components/events/event-form";
import { PageHeader } from "@/components/ui/page-header";
import { SongFormPageSkeleton } from "@/components/ui/skeletons";
import { requireLeader, requireModule } from "@/lib/auth/session";
import {
  getEventDates,
  getEventDetail,
  getUsersList,
} from "@/lib/events/queries";
import { buildOrganizationPageMetadata } from "@/lib/organization-metadata";

export async function generateMetadata(): Promise<Metadata> {
  return buildOrganizationPageMetadata(
    "Editar evento",
    "Atualize data, horário, responsável e dados administrativos do evento.",
  );
}

export const instant = false;

async function EditEventContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EditEventView id={id} />;
}

async function EditEventView({ id }: { id: string }) {
  "use cache: private";
  cacheLife("minutes");

  await requireModule("events");
  const admin = await requireLeader();
  const scope = admin.isSuborganization ? admin.activeOrganizationId : null;
  const [event, users, dates] = await Promise.all([
    getEventDetail(id, admin.organizationId, scope),
    getUsersList(admin.organizationId),
    getEventDates(admin.organizationId, scope),
  ]);
  if (!event) notFound();

  return (
    <div className="space-y-6">
      <PageHeader
        back={{ href: `/eventos/${event.id}`, label: event.name }}
        title="Editar evento"
        description="Altere o nome, a data, o horário, o responsável ou o tipo de evento."
      />
      <div className="surface p-5 sm:p-6">
        <EventForm
          mode="edit"
          eventId={event.id}
          users={users}
          existingDates={dates.filter((date) => date !== event.eventDate)}
          defaultValues={{
            name: event.name,
            eventDate: event.eventDate,
            startTime: event.startTime ?? "",
            responsibleId: event.responsibleId ?? "",
            eventType: event.eventType,
            meetingTypes: event.meetingTypes,
            meetingSummary: event.meetingSummary,
          }}
        />
      </div>
    </div>
  );
}

export default function EditEventPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <AppShell>
      <Suspense fallback={<SongFormPageSkeleton />}>
        <EditEventContent params={params} />
      </Suspense>
    </AppShell>
  );
}
