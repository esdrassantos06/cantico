import { Suspense } from "react";
import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/metadata";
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

export const metadata: Metadata = buildPageMetadata(
  "Novo evento",
  "Crie um novo evento com data, horário, responsável e equipa.",
);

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
            ? "Escolha uma nova data. Membros, atribuições e setlist serão copiados."
            : "Defina os dados administrativos do evento."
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
            meetingType: source?.meetingType ?? "",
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
