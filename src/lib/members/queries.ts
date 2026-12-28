import { and, asc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  organizationMember,
  user,
  userAvatar,
  userInstrumentTag,
} from "@/lib/db/schema";
import { parseAvatarConfig, type AvatarConfig } from "@/lib/avatar/config";
import type { OrganizationRole } from "@/lib/organizations/context";

export type MinistryMember = {
  id: string;
  name: string;
  bio: string | null;
  role: OrganizationRole;
  joinedAt: string;
  avatar: AvatarConfig;
  instruments: string[];
};

export type MinistryMemberProfile = MinistryMember & {
  ministryName: string;
};

async function getInstrumentsByUserIds(userIds: string[]) {
  if (userIds.length === 0) return new Map<string, string[]>();
  const rows = await getDb()
    .select({ userId: userInstrumentTag.userId, tag: userInstrumentTag.tag })
    .from(userInstrumentTag)
    .where(inArray(userInstrumentTag.userId, userIds))
    .orderBy(asc(userInstrumentTag.tag));
  const byUser = new Map<string, string[]>();
  for (const row of rows) {
    byUser.set(row.userId, [...(byUser.get(row.userId) ?? []), row.tag]);
  }
  return byUser;
}

export async function getMinistryMembers(
  organizationId: string,
): Promise<MinistryMember[]> {
  const rows = await getDb()
    .select({
      id: user.id,
      name: user.name,
      bio: user.bio,
      role: organizationMember.role,
      joinedAt: organizationMember.createdAt,
      avatarConfig: userAvatar.config,
    })
    .from(organizationMember)
    .innerJoin(user, eq(user.id, organizationMember.userId))
    .leftJoin(userAvatar, eq(userAvatar.userId, user.id))
    .where(eq(organizationMember.organizationId, organizationId))
    .orderBy(asc(user.name));
  const instruments = await getInstrumentsByUserIds(rows.map((row) => row.id));
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    bio: row.bio?.trim() || null,
    role: row.role as OrganizationRole,
    joinedAt: row.joinedAt.toISOString(),
    avatar: parseAvatarConfig(row.avatarConfig),
    instruments: instruments.get(row.id) ?? [],
  }));
}

export async function getMinistryMemberProfile(
  organizationId: string,
  memberId: string,
  ministryName: string,
): Promise<MinistryMemberProfile | null> {
  const [row] = await getDb()
    .select({
      id: user.id,
      name: user.name,
      bio: user.bio,
      role: organizationMember.role,
      joinedAt: organizationMember.createdAt,
      avatarConfig: userAvatar.config,
    })
    .from(organizationMember)
    .innerJoin(user, eq(user.id, organizationMember.userId))
    .leftJoin(userAvatar, eq(userAvatar.userId, user.id))
    .where(
      and(
        eq(organizationMember.organizationId, organizationId),
        eq(organizationMember.userId, memberId),
      ),
    )
    .limit(1);
  if (!row) return null;
  const instruments = await getInstrumentsByUserIds([row.id]);
  return {
    id: row.id,
    name: row.name,
    bio: row.bio?.trim() || null,
    role: row.role as OrganizationRole,
    joinedAt: row.joinedAt.toISOString(),
    avatar: parseAvatarConfig(row.avatarConfig),
    instruments: instruments.get(row.id) ?? [],
    ministryName,
  };
}
