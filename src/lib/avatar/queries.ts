import { eq, inArray } from "drizzle-orm";
import { cacheLife } from "next/cache";
import { getDb } from "@/lib/db";
import { userAvatar } from "@/lib/db/schema";
import { parseAvatarConfig, type AvatarConfig } from "./config";

export async function getUserAvatar(userId: string): Promise<AvatarConfig> {
  "use cache: private";
  cacheLife("hours");

  const [row] = await getDb()
    .select({ config: userAvatar.config })
    .from(userAvatar)
    .where(eq(userAvatar.userId, userId))
    .limit(1);
  return parseAvatarConfig(row?.config);
}

export async function getAvatarsByUserIds(
  userIds: string[],
): Promise<Map<string, AvatarConfig>> {
  if (userIds.length === 0) return new Map();
  const rows = await getDb()
    .select({ userId: userAvatar.userId, config: userAvatar.config })
    .from(userAvatar)
    .where(inArray(userAvatar.userId, userIds));
  return new Map(
    rows.map((row) => [row.userId, parseAvatarConfig(row.config)]),
  );
}
