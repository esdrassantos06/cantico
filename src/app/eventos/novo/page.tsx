import { Suspense } from "react";
import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import { buildOrganizationPageMetadata } from "@/lib/organization-metadata";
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
import { getOrganizationSettings } from "@/lib/settings/installation";

export async function generateMetadata(): Promise<Metadata> {
  return buildOrganizationPageMetadata(
    "Novo evento",
    "Crie um novo evento com data, horário, responsável e equipa.",
  );
}

async function NewEventContent({
  searchParams,
}: {
  searchParams: Promise<{ duplicar?: string }>;
}) {
  const { duplicar } = await searchParams;
  return <NewEventView duplicateFromId={duplicar} />;
}

async function NewEventView({ duplicateFromId }: { duplicateFromId?: string }) {
  "use cache: private";
  cacheLife("minutes");

  await requireModule("events");
  const admin = await requireLeader();
  const scope = admin.isSuborganization ? admin.activeOrganizationId : null;
  const [users, dates, settings] = await Promise.all([
    getUsersList(admin.organizationId),
    getEventDates(admin.organizationId, scope),
    getOrganizationSettings(admin.organizationId),
  ]);
  const source = duplicateFromId
    ? await getEventDetail(duplicateFromId, admin.organizationId, scope)
    : null;

  return (
    <div className="space-y-6">
      <PageHeader
        back={{ href: "/eventos", label: "Eventos" }}
        title={source ? "Duplicar evento" : "Novo evento"}
        description={
          source
            ? "Escolha uma nova data. A equipa, as atribuições e o setlist são copiados."
            : "Escolha a data, o horário, o responsável e o tipo de evento. A equipa e o setlist definem-se depois."
        }
      />
      <div className="surface p-5 sm:p-6">
        <EventForm
          mode="create"
          duplicateFromId={source ? source.id : undefined}
          users={users}
          existingDates={dates}
          defaultValues={{
            name: source?.name ?? "",
            eventDate: "",
            startTime: source?.startTime ?? settings.defaultEventTime,
            responsibleId: source?.responsibleId ?? "",
            eventType: source?.eventType ?? "service",
            meetingTypes: source?.meetingTypes ?? [],
            meetingSummary: source?.meetingSummary ?? [],
          }}
        />
      </div>
    </div>
  );
}

export const instant = false;

export default function NewEventPage({
  searchParams,
}: {
  searchParams: Promise<{ duplicar?: string }>;
}) {
  return (
    <AppShell>
      <Suspense fallback={<SongFormPageSkeleton />}>
        <NewEventContent searchParams={searchParams} />
      </Suspense>
    </AppShell>
  );
}
