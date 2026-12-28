import { Suspense } from "react";
import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import { buildOrganizationPageMetadata } from "@/lib/organization-metadata";
import { AppShell } from "@/components/layout/app-shell";
import { HistoryList } from "@/components/history/history-list";
import { EventsPageSkeleton } from "@/components/ui/skeletons";
import { requireModule } from "@/lib/auth/session";
import { getEventDetail, getEventsList } from "@/lib/events/queries";
import type { EventDetail } from "@/lib/events/types";

export async function generateMetadata(): Promise<Metadata> {
  return buildOrganizationPageMetadata(
    "Histórico",
    "Consulte eventos finalizados com snapshots preservados de setlists e escalas.",
  );
}

async function HistoryContent() {
  "use cache: private";
  cacheLife("minutes");

  const user = await requireModule("history");
  const scope = user.isSuborganization ? user.activeOrganizationId : null;
  const eventsList = await getEventsList({
    organizationId: user.organizationId,
    suborganizationId: scope,
    publishedOnly: true,
  });
  const finalized = eventsList.sort((left, right) =>
    right.eventDate.localeCompare(left.eventDate),
  );
  const details = await Promise.all(
    finalized.map((item) =>
      getEventDetail(item.id, user.organizationId, scope),
    ),
  );
  const events = details.filter((item): item is EventDetail => item !== null);
  return <HistoryList events={events} />;
}

export const instant = false;

export default function HistoryPage() {
  return (
    <AppShell>
      <Suspense fallback={<EventsPageSkeleton />}>
        <HistoryContent />
      </Suspense>
    </AppShell>
  );
}
