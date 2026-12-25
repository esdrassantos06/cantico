import { Suspense } from "react";
import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/metadata";
import { AppShell } from "@/components/layout/app-shell";
import { HistoryList } from "@/components/history/history-list";
import { EventsPageSkeleton } from "@/components/ui/skeletons";
import { requireUser } from "@/lib/auth/session";
import { getEventDetail, getEventsList } from "@/lib/events/queries";
import type { EventDetail } from "@/lib/events/types";

export const metadata: Metadata = buildPageMetadata(
  "Histórico",
  "Consulte eventos finalizados com snapshots preservados de setlists e escalas.",
);

async function HistoryContent() {
  "use cache: private";
  cacheLife("minutes");

  await requireUser();
  const eventsList = await getEventsList();
  const finalized = eventsList
    .filter((item) => item.status === "finalized")
    .sort((left, right) => right.eventDate.localeCompare(left.eventDate));
  const details = await Promise.all(
    finalized.map((item) => getEventDetail(item.id)),
  );
  const events = details.filter((item): item is EventDetail => item !== null);
  return <HistoryList events={events} />;
}

export default function HistoryPage() {
  return (
    <AppShell>
      <Suspense fallback={<EventsPageSkeleton />}>
        <HistoryContent />
      </Suspense>
    </AppShell>
  );
}
