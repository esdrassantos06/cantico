import { count, desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { songSuggestion, user } from "@/lib/db/schema";
import { getRehearsals } from "@/lib/rehearsals/queries";
import {
  filterVisibleGivingOptions,
  getHomeSettings,
} from "@/lib/home/settings";

export async function getHomeCommunityData(
  organizationId: string,
  suborganizationId: string | null,
  options: { includeRehearsals: boolean; includeSuggestions: boolean },
) {
  const [settings, rehearsals, suggestions, suggestionCount] =
    await Promise.all([
      getHomeSettings(organizationId),
      options.includeRehearsals
        ? getRehearsals(organizationId, suborganizationId)
        : Promise.resolve({ fixed: [], extraordinary: [] }),
      options.includeSuggestions
        ? getDb()
            .select({
              id: songSuggestion.id,
              userId: songSuggestion.userId,
              title: songSuggestion.title,
              artist: songSuggestion.artist,
              link: songSuggestion.link,
              note: songSuggestion.note,
              createdAt: songSuggestion.createdAt,
              userName: user.name,
            })
            .from(songSuggestion)
            .innerJoin(user, eq(user.id, songSuggestion.userId))
            .where(eq(songSuggestion.organizationId, organizationId))
            .orderBy(desc(songSuggestion.createdAt))
            .limit(50)
        : Promise.resolve([]),
      options.includeSuggestions
        ? getDb()
            .select({ value: count() })
            .from(songSuggestion)
            .where(eq(songSuggestion.organizationId, organizationId))
        : Promise.resolve([{ value: 0 }]),
    ]);
  return {
    notice: settings.notice,
    givingOptions: filterVisibleGivingOptions(settings.givingOptions),
    rehearsals,
    suggestions: suggestions.map((item) => ({
      ...item,
      createdAt: item.createdAt.toISOString(),
    })),
    suggestionsTotal: suggestionCount[0]?.value ?? 0,
  };
}

export async function getOnlineOrganizationMembers(
  organizationId: string,
  includeNames: boolean,
) {
  const { and, eq, gt } = await import("drizzle-orm");
  const { organizationMember, userPresence } = await import("@/lib/db/schema");
  const cutoff = new Date(Date.now() - 2 * 60 * 1000);
  const rows = await getDb()
    .select({ id: user.id, name: user.name })
    .from(userPresence)
    .innerJoin(user, eq(user.id, userPresence.userId))
    .innerJoin(
      organizationMember,
      eq(organizationMember.userId, userPresence.userId),
    )
    .where(
      and(
        eq(organizationMember.organizationId, organizationId),
        gt(userPresence.lastSeenAt, cutoff),
      ),
    );
  return {
    count: rows.length,
    members: includeNames ? rows : [],
  };
}
