import { and, desc, eq, isNull } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { pushSubscription } from "@/lib/db/schema";

export type PushSubscriptionDto = {
  id: string;
  deviceLabel: string | null;
  userAgent: string | null;
  createdAt: Date;
  lastUsedAt: Date | null;
};

export async function getUserPushSubscriptions(
  userId: string,
): Promise<PushSubscriptionDto[]> {
  return getDb()
    .select({
      id: pushSubscription.id,
      deviceLabel: pushSubscription.deviceLabel,
      userAgent: pushSubscription.userAgent,
      createdAt: pushSubscription.createdAt,
      lastUsedAt: pushSubscription.lastUsedAt,
    })
    .from(pushSubscription)
    .where(
      and(
        eq(pushSubscription.userId, userId),
        isNull(pushSubscription.revokedAt),
      ),
    )
    .orderBy(desc(pushSubscription.createdAt));
}
