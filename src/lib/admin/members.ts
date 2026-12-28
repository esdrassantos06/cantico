import { and, asc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  organization,
  organizationMember,
  user,
  userInstrumentTag,
} from "@/lib/db/schema";
import type { OrganizationRole } from "@/lib/organizations/context";

export type MemberAdminView = {
  id: string;
  name: string;
  email: string;
  role: OrganizationRole;
  tags: string[];
  ministries: { id: string; name: string }[];
};

export async function getAdminMembersData(organizationId: string) {
  const db = getDb();
  const suborganizations = await db
    .select({ id: organization.id, name: organization.name })
    .from(organization)
    .where(eq(organization.parentId, organizationId))
    .orderBy(asc(organization.name));
  const suborganizationIds = suborganizations.map((item) => item.id);

  const [users, masterAdmins, tags, assignments] = await Promise.all([
    db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        role: organizationMember.role,
        isMasterAdmin: user.isMasterAdmin,
      })
      .from(organizationMember)
      .innerJoin(user, eq(user.id, organizationMember.userId))
      .where(eq(organizationMember.organizationId, organizationId))
      .orderBy(asc(user.name)),
    db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
      })
      .from(user)
      .where(eq(user.isMasterAdmin, true))
      .orderBy(asc(user.name)),
    db
      .select({ userId: userInstrumentTag.userId, tag: userInstrumentTag.tag })
      .from(userInstrumentTag),
    suborganizationIds.length > 0
      ? db
          .select({
            userId: organizationMember.userId,
            ministryId: organization.id,
            ministryName: organization.name,
          })
          .from(organizationMember)
          .innerJoin(
            organization,
            eq(organization.id, organizationMember.organizationId),
          )
          .where(inArray(organizationMember.organizationId, suborganizationIds))
      : Promise.resolve([]),
  ]);

  const tagsByUser = new Map<string, string[]>();
  for (const row of tags) {
    tagsByUser.set(row.userId, [
      ...(tagsByUser.get(row.userId) ?? []),
      row.tag,
    ]);
  }
  const ministriesByUser = new Map<string, { id: string; name: string }[]>();
  for (const row of assignments) {
    ministriesByUser.set(row.userId, [
      ...(ministriesByUser.get(row.userId) ?? []),
      { id: row.ministryId, name: row.ministryName },
    ]);
  }

  const membersById = new Map<string, MemberAdminView>();
  for (const member of users) {
    membersById.set(member.id, {
      id: member.id,
      name: member.name,
      email: member.email,
      role: (member.isMasterAdmin ? "master" : member.role) as OrganizationRole,
      tags: tagsByUser.get(member.id) ?? [],
      ministries: ministriesByUser.get(member.id) ?? [],
    });
  }
  for (const member of masterAdmins) {
    if (membersById.has(member.id)) continue;
    membersById.set(member.id, {
      id: member.id,
      name: member.name,
      email: member.email,
      role: "master",
      tags: tagsByUser.get(member.id) ?? [],
      ministries: ministriesByUser.get(member.id) ?? [],
    });
  }

  const members = Array.from(membersById.values()).sort((left, right) =>
    left.name.localeCompare(right.name),
  );

  return { members, allMinistries: suborganizations };
}

export async function getUserMinistries(
  userId: string,
  organizationId: string,
) {
  return getDb()
    .select({ id: organization.id, name: organization.name })
    .from(organizationMember)
    .innerJoin(
      organization,
      eq(organization.id, organizationMember.organizationId),
    )
    .where(
      and(
        eq(organizationMember.userId, userId),
        eq(organization.parentId, organizationId),
      ),
    )
    .orderBy(asc(organization.name));
}
