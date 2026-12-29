import "fake-indexeddb/auto";
import { afterEach, describe, expect, it } from "vitest";
import {
  clearOfflineData,
  loadOfflineSnapshot,
  saveOfflineSnapshot,
} from "./db";
import type { OfflineSnapshot } from "./types";

const snapshot: OfflineSnapshot = {
  syncedAt: "2027-06-01T10:00:00.000Z",
  organizationName: "Igreja Teste",
  events: [
    {
      id: "ev-1",
      name: "Culto",
      eventDate: "2027-06-15",
      startTime: "10:00",
      status: "finalized",
      responsibleName: "Ana",
      assignment: "Violão",
      isMinister: true,
    },
  ],
  eventDetails: {
    "ev-1": {
      id: "ev-1",
      name: "Culto",
      eventDate: "2027-06-15",
      startTime: "10:00",
      status: "finalized",
      responsibleId: "user-1",
      responsibleName: "Ana",
      eventType: "service",
      meetingTypes: [],
      meetingSummary: [],
      ministers: [
        {
          id: "em-1",
          userId: "user-1",
          name: "Ana",
          email: "ana@example.test",
          assignment: "Violão",
          isMinister: true,
          isGuest: false,
        },
      ],
      songs: [
        {
          id: "es-1",
          eventId: "ev-1",
          slot: "numbered:1",
          category: "numbered",
          position: 1,
          songId: "song-1",
          versionId: "version-1",
          songBank: "official",
          title: "Canção",
          mainArtist: "Artista",
          versionLabel: "Original",
          versionPerformer: "Artista",
          versionUrl: "https://youtu.be/abc",
          musicalKey: "G",
          bpm: 80,
          youtubeUrl: "https://youtu.be/abc",
          youtubeMusicUrl: null,
          spotifyUrl: null,
          chordsUrl: null,
          chordsVerified: false,
        },
      ],
      unavailabilities: [],
    },
  },
  officialSongs: [
    {
      id: "song-1",
      bank: "official",
      title: "Canção",
      mainArtist: "Artista",
      originalKey: "G",
      bpm: 80,
      chordsUrl: null,
      chordsVerified: false,
      versions: [
        {
          id: "version-1",
          label: "Original",
          performer: "Artista",
          url: "https://youtu.be/abc",
        },
      ],
    },
  ],
  externalSongs: [],
  preferredKeys: { "song-1": "A" },
};

describe("adaptador IndexedDB offline", () => {
  afterEach(async () => {
    await clearOfflineData();
  });

  it("guarda e reconstrói o snapshot por utilizador", async () => {
    await saveOfflineSnapshot("user-1", snapshot);
    const loaded = await loadOfflineSnapshot("user-1");

    expect(loaded).toMatchObject({
      syncedAt: snapshot.syncedAt,
      organizationName: "Igreja Teste",
      preferredKeys: { "song-1": "A" },
    });
    expect(loaded?.events).toEqual(snapshot.events);
    expect(loaded?.eventDetails["ev-1"]?.songs).toHaveLength(1);
    expect(loaded?.officialSongs).toHaveLength(1);
    expect(loaded?.externalSongs).toEqual([]);
  });

  it("isola os dados por prefixo de utilizador", async () => {
    await saveOfflineSnapshot("user-1", snapshot);
    expect(await loadOfflineSnapshot("user-2")).toBeNull();
  });

  it("limpa os dados offline", async () => {
    await saveOfflineSnapshot("user-1", snapshot);
    await clearOfflineData();
    expect(await loadOfflineSnapshot("user-1")).toBeNull();
  });
});
