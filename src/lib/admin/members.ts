import { asc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  ministry,
  user,
  userInstrumentTag,
  userMinistry,
} from "@/lib/db/schema";

export type MemberAdminView = {
  id: string;
  name: string;
  email: string;
  role: "admin" | "user";
  tags: string[];
  ministries: { id: string; name: string }[];
};

export async function getAdminMembersData() {
  const db = getDb();
  const [users, tags, assignments, allMinistries] = await Promise.all([
    db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      })
      .from(user)
      .orderBy(asc(user.name)),
    db
      .select({ userId: userInstrumentTag.userId, tag: userInstrumentTag.tag })
      .from(userInstrumentTag),
    db
      .select({
        userId: userMinistry.userId,
        ministryId: ministry.id,
        ministryName: ministry.name,
      })
      .from(userMinistry)
      .innerJoin(ministry, eq(ministry.id, userMinistry.ministryId)),
    db.select().from(ministry).orderBy(asc(ministry.name)),
  ]);

  const tagsByUser = new Map<string, string[]>();
  for (const row of tags) {
    tagsByUser.set(row.userId, [...(tagsByUser.get(row.userId) ?? []), row.tag]);
  }
  const ministriesByUser = new Map<
    string,
    { id: string; name: string }[]
  >();
  for (const row of assignments) {
    ministriesByUser.set(row.userId, [
      ...(ministriesByUser.get(row.userId) ?? []),
      { id: row.ministryId, name: row.ministryName },
    ]);
  }

  const members: MemberAdminView[] = users.map((member) => ({
    id: member.id,
    name: member.name,
    email: member.email,
    role: member.role === "admin" ? "admin" : "user",
    tags: tagsByUser.get(member.id) ?? [],
    ministries: ministriesByUser.get(member.id) ?? [],
  }));

  return { members, allMinistries };
}

export async function getUserMinistries(userId: string) {
  return getDb()
    .select({ id: ministry.id, name: ministry.name })
    .from(userMinistry)
    .innerJoin(ministry, eq(ministry.id, userMinistry.ministryId))
    .where(eq(userMinistry.userId, userId))
    .orderBy(asc(ministry.name));
}
