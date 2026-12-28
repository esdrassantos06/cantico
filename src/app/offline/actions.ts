"use server";

import { requireUser } from "@/lib/auth/session";
import {
  getEventDetail,
  getEventsList,
} from "@/lib/events/queries";
import type { OfflineSnapshot } from "@/lib/offline/types";
import {
  getSongsByBank,
  getUserPreferredKeys,
} from "@/lib/repertoire/queries";

export async function getOfflineSnapshotAction(): Promise<OfflineSnapshot> {
  const user = await requireUser();
  const canManage =
    user.role === "master" || user.role === "admin" || user.role === "leader";
  const scope = user.isSuborganization ? user.activeOrganizationId : null;
  const eventsRows = await getEventsList({
    organizationId: user.organizationId,
    suborganizationId: scope,
    publishedOnly: !canManage,
    userId: user.id,
  });
  const events = eventsRows.slice(0, 40).map((item) => ({
    id: item.id,
    name: item.name,
    eventDate: item.eventDate,
    startTime: item.startTime,
    status: item.status,
    responsibleName: item.responsibleName,
    assignment: item.assignment,
    isMinister: item.isMinister,
  }));
  const detailRows = await Promise.all(
    events.map((item) =>
      getEventDetail(item.id, user.organizationId, scope),
    ),
  );
  const eventDetails: OfflineSnapshot["eventDetails"] = {};
  for (const detail of detailRows) {
    if (detail) eventDetails[detail.id] = detail;
  }

  const hasRepertoire = user.enabledModules.includes("repertoire");
  const [officialSongs, externalSongs, preferredKeys] = hasRepertoire
    ? await Promise.all([
        getSongsByBank("official", user.organizationId),
        getSongsByBank("external", user.organizationId),
        getUserPreferredKeys(user.id),
      ])
    : [[], [], {}];

  return {
    syncedAt: new Date().toISOString(),
    organizationName: user.organizationName,
    events,
    eventDetails,
    officialSongs,
    externalSongs,
    preferredKeys,
  };
}
