import { and, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { eventMinister } from "@/lib/db/schema";
import type { CurrentUser } from "@/lib/auth/session";
import type { EventStatus } from "./policy";

export async function isEventMinister(
  eventId: string,
  userId: string,
): Promise<boolean> {
  const [row] = await getDb()
    .select({ id: eventMinister.id })
    .from(eventMinister)
    .where(
      and(
        eq(eventMinister.eventId, eventId),
        eq(eventMinister.userId, userId),
        eq(eventMinister.isMinister, true),
      ),
    )
    .limit(1);
  return Boolean(row);
}

export async function canManageEventSetlist(
  eventId: string,
  user: CurrentUser,
): Promise<boolean> {
  if (user.role === "admin") return true;
  return isEventMinister(eventId, user.id);
}

export function canViewEventStatus(
  status: EventStatus,
  role: CurrentUser["role"],
): boolean {
  return role === "admin" || status === "finalized";
}
