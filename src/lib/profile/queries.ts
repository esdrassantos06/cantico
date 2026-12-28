import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { user } from "@/lib/db/schema";

export async function getUserBio(userId: string): Promise<string | null> {
  const [row] = await getDb()
    .select({ bio: user.bio })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);
  return row?.bio?.trim() || null;
}
