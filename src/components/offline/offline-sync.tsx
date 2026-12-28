"use client";

import { useEffect } from "react";
import { getOfflineSnapshotAction } from "@/app/offline/actions";
import { saveOfflineSnapshot } from "@/lib/offline/db";

export function OfflineSync({
  userId,
  contextId,
}: {
  userId: string;
  contextId: string;
}) {
  useEffect(() => {
    let active = true;
    let running = false;

    async function sync() {
      if (!active || running || !navigator.onLine) return;
      running = true;
      try {
        const snapshot = await getOfflineSnapshotAction();
        if (active) await saveOfflineSnapshot(userId, snapshot);
      } catch {
        // A sincronização offline é best-effort; a UI online não deve falhar.
      } finally {
        running = false;
      }
    }

    void sync();
    const handleVisibility = () => {
      if (document.visibilityState === "visible") void sync();
    };
    window.addEventListener("online", sync);
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      active = false;
      window.removeEventListener("online", sync);
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [contextId, userId]);

  return null;
}
