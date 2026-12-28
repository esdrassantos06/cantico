import type { OfflineSnapshot } from "./types";

const DB_NAME = "cantico-offline";
const DB_VERSION = 1;
export const OFFLINE_USER_STORAGE_KEY = "cantico-offline-user";

export const OFFLINE_STORES = {
  events: "events",
  eventDetails: "eventDetails",
  setlists: "setlists",
  repertoire: "repertoire",
  meta: "meta",
} as const;

type StoreName = (typeof OFFLINE_STORES)[keyof typeof OFFLINE_STORES];

function keyPrefix(userId: string): string {
  return `${userId}:`;
}

function keyRange(userId: string): IDBKeyRange {
  return IDBKeyRange.bound(keyPrefix(userId), `${keyPrefix(userId)}\uffff`);
}

export function openOfflineDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB indisponível"));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      for (const store of Object.values(OFFLINE_STORES)) {
        if (!db.objectStoreNames.contains(store)) {
          db.createObjectStore(store);
        }
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function transactionDone(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function getOfflineUserId(): string | null {
  if (typeof localStorage === "undefined") return null;
  return localStorage.getItem(OFFLINE_USER_STORAGE_KEY);
}

export function setOfflineUserId(userId: string): void {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(OFFLINE_USER_STORAGE_KEY, userId);
}

export async function saveOfflineSnapshot(
  userId: string,
  snapshot: OfflineSnapshot,
): Promise<void> {
  const db = await openOfflineDb();
  try {
    const tx = db.transaction(Object.values(OFFLINE_STORES), "readwrite");
    const stores = Object.values(OFFLINE_STORES).map((name) =>
      tx.objectStore(name),
    );
    for (const store of stores) store.clear();

    const prefix = keyPrefix(userId);
    const [
      eventsStore,
      detailsStore,
      setlistsStore,
      repertoireStore,
      metaStore,
    ] = stores;
    for (const item of snapshot.events) {
      eventsStore.put(item, `${prefix}event:${item.id}`);
    }
    for (const [eventId, detail] of Object.entries(snapshot.eventDetails)) {
      detailsStore.put(detail, `${prefix}detail:${eventId}`);
      setlistsStore.put(
        { eventId, songs: detail.songs },
        `${prefix}setlist:${eventId}`,
      );
    }
    for (const songItem of snapshot.officialSongs) {
      repertoireStore.put(songItem, `${prefix}song:official:${songItem.id}`);
    }
    for (const songItem of snapshot.externalSongs) {
      repertoireStore.put(songItem, `${prefix}song:external:${songItem.id}`);
    }
    metaStore.put(
      {
        syncedAt: snapshot.syncedAt,
        organizationName: snapshot.organizationName,
        preferredKeys: snapshot.preferredKeys,
      },
      `${prefix}sync`,
    );
    await transactionDone(tx);
    setOfflineUserId(userId);
  } finally {
    db.close();
  }
}

export async function loadOfflineSnapshot(
  userId: string,
): Promise<OfflineSnapshot | null> {
  const db = await openOfflineDb();
  try {
    const tx = db.transaction(
      [
        OFFLINE_STORES.events,
        OFFLINE_STORES.eventDetails,
        OFFLINE_STORES.repertoire,
        OFFLINE_STORES.meta,
      ],
      "readonly",
    );
    const prefix = keyPrefix(userId);
    const range = keyRange(userId);
    const meta = await requestResult(
      tx.objectStore(OFFLINE_STORES.meta).get(`${prefix}sync`),
    );
    if (!meta) return null;
    const [events, details, repertoire] = await Promise.all([
      requestResult(tx.objectStore(OFFLINE_STORES.events).getAll(range)),
      requestResult(tx.objectStore(OFFLINE_STORES.eventDetails).getAll(range)),
      requestResult(tx.objectStore(OFFLINE_STORES.repertoire).getAll(range)),
    ]);
    const eventDetails = Object.fromEntries(
      (details as { id: string }[]).map((detail) => [detail.id, detail]),
    ) as OfflineSnapshot["eventDetails"];
    const songs = repertoire as OfflineSnapshot["officialSongs"];
    const metaValue = meta as {
      syncedAt: string;
      organizationName: string;
      preferredKeys: Record<string, string>;
    };
    return {
      syncedAt: metaValue.syncedAt,
      organizationName: metaValue.organizationName,
      preferredKeys: metaValue.preferredKeys ?? {},
      events: events as OfflineSnapshot["events"],
      eventDetails,
      officialSongs: songs.filter((item) => item.bank === "official"),
      externalSongs: songs.filter((item) => item.bank === "external"),
    };
  } finally {
    db.close();
  }
}

export async function clearOfflineData(): Promise<void> {
  if (typeof indexedDB !== "undefined") {
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.deleteDatabase(DB_NAME);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
      request.onblocked = () => resolve();
    });
  }
  if (typeof localStorage !== "undefined") {
    localStorage.removeItem(OFFLINE_USER_STORAGE_KEY);
  }
}

export type { StoreName };
