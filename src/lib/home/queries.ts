import { desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { songSuggestion, user } from "@/lib/db/schema";
import { getRehearsals } from "@/lib/rehearsals/queries";
import { getHomeSettings } from "@/lib/home/settings";

export async function getHomeCommunityData(
  organizationId: string,
  suborganizationId: string | null,
  includeRehearsals: boolean,
) {
  const [settings, rehearsals, suggestions] = await Promise.all([
    getHomeSettings(organizationId),
    includeRehearsals
      ? getRehearsals(organizationId, suborganizationId)
      : Promise.resolve({ fixed: [], extraordinary: [] }),
    getDb()
      .select({
        id: songSuggestion.id,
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
      .limit(12),
  ]);
  return {
    notice: settings.notice,
    givingOptions: settings.givingOptions.filter((item) => item.method.trim()),
    rehearsals,
    suggestions: suggestions.map((item) => ({
      ...item,
      createdAt: item.createdAt.toISOString(),
    })),
  };
}
