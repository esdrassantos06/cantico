"use server";

import { requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { userPresence } from "@/lib/db/schema";

export async function touchPresenceAction(): Promise<{ ok?: true }> {
  const user = await requireUser();
  await getDb()
    .insert(userPresence)
    .values({ userId: user.id, lastSeenAt: new Date() })
    .onConflictDoUpdate({
      target: userPresence.userId,
      set: { lastSeenAt: new Date() },
    });
  return { ok: true };
}
