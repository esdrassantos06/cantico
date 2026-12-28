import type { EventDetail } from "@/lib/events/types";
import type { EventStatus } from "@/lib/events/policy";
import type { SongWithVersions } from "@/lib/repertoire/types";

export type OfflineEvent = {
  id: string;
  name: string;
  eventDate: string;
  startTime: string | null;
  status: EventStatus;
  responsibleName: string | null;
  assignment: string | null;
  isMinister: boolean | null;
};

export type OfflineSnapshot = {
  syncedAt: string;
  organizationName: string;
  events: OfflineEvent[];
  eventDetails: Record<string, EventDetail>;
  officialSongs: SongWithVersions[];
  externalSongs: SongWithVersions[];
  preferredKeys: Record<string, string>;
};
