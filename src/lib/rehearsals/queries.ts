import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  rehearsal,
  rehearsalParticipant,
  user,
} from "@/lib/db/schema";

export type RehearsalReplacementView = {
  id: string;
  name: string;
  date: string;
  startTime: string;
  description: string | null;
};

export type RehearsalView = {
  id: string;
  kind: "fixed" | "extraordinary";
  name: string;
  weekday: number | null;
  date: string | null;
  startTime: string;
  description: string | null;
  replacesRehearsalId: string | null;
  replacesName: string | null;
  participants: { id: string; name: string }[];
  replacement: RehearsalReplacementView | null;
};

function todayInTimeZone(): string {
  const timeZone = process.env.APP_TIMEZONE?.trim() || "Europe/Lisbon";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export async function getRehearsals(
  organizationId: string,
  suborganizationId: string | null,
): Promise<{ fixed: RehearsalView[]; extraordinary: RehearsalView[] }> {
  const db = getDb();
  const scope = suborganizationId
    ? eq(rehearsal.suborganizationId, suborganizationId)
    : undefined;
  const rows = await db
    .select({
      id: rehearsal.id,
      kind: rehearsal.kind,
      name: rehearsal.name,
      weekday: rehearsal.weekday,
      date: rehearsal.date,
      startTime: rehearsal.startTime,
      description: rehearsal.description,
      replacesRehearsalId: rehearsal.replacesRehearsalId,
    })
    .from(rehearsal)
    .where(
      and(
        eq(rehearsal.organizationId, organizationId),
        scope,
        isNull(rehearsal.cancelledAt),
      ),
    )
    .orderBy(
      asc(rehearsal.weekday),
      asc(rehearsal.date),
      asc(rehearsal.startTime),
    );
  const ids = rows.map((row) => row.id);
  const participants = ids.length
    ? await db
        .select({
          rehearsalId: rehearsalParticipant.rehearsalId,
          id: user.id,
          name: user.name,
        })
        .from(rehearsalParticipant)
        .innerJoin(user, eq(user.id, rehearsalParticipant.userId))
        .where(inArray(rehearsalParticipant.rehearsalId, ids))
        .orderBy(asc(user.name))
    : [];
  const participantsByRehearsal = new Map<
    string,
    { id: string; name: string }[]
  >();
  for (const row of participants) {
    participantsByRehearsal.set(row.rehearsalId, [
      ...(participantsByRehearsal.get(row.rehearsalId) ?? []),
      { id: row.id, name: row.name },
    ]);
  }
  const nameById = new Map(rows.map((row) => [row.id, row.name]));
  const today = todayInTimeZone();

  const all: RehearsalView[] = rows.map((row) => ({
    ...row,
    kind: row.kind as "fixed" | "extraordinary",
    replacesName: row.replacesRehearsalId
      ? (nameById.get(row.replacesRehearsalId) ?? null)
      : null,
    participants: participantsByRehearsal.get(row.id) ?? [],
    replacement: null,
  }));

  const upcomingExtraordinary = all
    .filter(
      (item) =>
        item.kind === "extraordinary" &&
        item.date !== null &&
        item.date >= today,
    )
    .sort(
      (left, right) =>
        (left.date ?? "").localeCompare(right.date ?? "") ||
        left.startTime.localeCompare(right.startTime),
    );
  const replacementByFixed = new Map<string, RehearsalReplacementView>();
  for (const item of upcomingExtraordinary) {
    if (
      item.replacesRehearsalId &&
      item.date &&
      !replacementByFixed.has(item.replacesRehearsalId)
    ) {
      replacementByFixed.set(item.replacesRehearsalId, {
        id: item.id,
        name: item.name,
        date: item.date,
        startTime: item.startTime,
        description: item.description,
      });
    }
  }
  const fixed = all
    .filter((item) => item.kind === "fixed")
    .map((item) => ({
      ...item,
      replacement: replacementByFixed.get(item.id) ?? null,
    }))
    .sort(
      (left, right) =>
        (left.weekday ?? 0) - (right.weekday ?? 0) ||
        left.startTime.localeCompare(right.startTime),
    );
  return { fixed, extraordinary: upcomingExtraordinary };
}
