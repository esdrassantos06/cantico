import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { EventForm } from "@/components/events/event-form";
import { SongFormPageSkeleton } from "@/components/ui/skeletons";
import { requireAdmin } from "@/lib/auth/session";
import {
  getEventDates,
  getEventDetail,
  getUsersList,
} from "@/lib/events/queries";

export const instant = false;

async function EditEventContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const [event, users, dates] = await Promise.all([
    getEventDetail(id),
    getUsersList(),
    getEventDates(),
  ]);
  if (!event) notFound();

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-border space-y-1">
        <h1 className="text-2xl font-semibold tracking-[-0.03em]">
          Editar evento
        </h1>
        <p className="text-sm text-muted-foreground">{event.name}</p>
      </div>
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
        }}
      />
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
