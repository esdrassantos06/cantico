"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin, requireLeader } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import {
  invalidateExternalSongsCache,
  invalidateOfficialSongsCache,
} from "@/lib/cache";
import { song, songTag, songTagLink } from "@/lib/db/schema";

export async function createTagAction(
  formData: FormData,
): Promise<{ ok?: true; error?: string }> {
  const admin = await requireAdmin();
  const parsed = z
    .object({
      name: z.string().trim().min(2, "Nome muito curto.").max(40),
      color: z
        .string()
        .regex(/^#[0-9a-fA-F]{6}$/, "Cor inválida.")
        .optional()
        .or(z.literal("")),
    })
    .safeParse({
      name: formData.get("name"),
      color: formData.get("color") ?? "",
    });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }
  const db = getDb();
  const [existing] = await db
    .select({ id: songTag.id })
    .from(songTag)
    .where(
      and(
        eq(songTag.organizationId, admin.organizationId),
        eq(songTag.name, parsed.data.name),
      ),
    )
    .limit(1);
  if (existing) return { error: "Já existe uma tag com esse nome." };
  await db.insert(songTag).values({
    organizationId: admin.organizationId,
    name: parsed.data.name,
    color: parsed.data.color || null,
  });
  invalidateOfficialSongsCache();
  invalidateExternalSongsCache();
  invalidateOfficialSongsCache();
  invalidateExternalSongsCache();
  revalidatePath("/repertorio");
  return { ok: true };
}

export async function deleteTagAction(
  formData: FormData,
): Promise<{ ok?: true; error?: string }> {
  const admin = await requireAdmin();
  const parsed = z.uuid().safeParse(formData.get("tagId"));
  if (!parsed.success) return { error: "Tag inválida." };
  const [deleted] = await getDb()
    .delete(songTag)
    .where(
      and(
        eq(songTag.id, parsed.data),
        eq(songTag.organizationId, admin.organizationId),
      ),
    )
    .returning({ id: songTag.id });
  if (!deleted) return { error: "Tag não encontrada." };
  invalidateOfficialSongsCache();
  invalidateExternalSongsCache();
  invalidateOfficialSongsCache();
  invalidateExternalSongsCache();
  revalidatePath("/repertorio");
  return { ok: true };
}

export async function setSongTagsAction(input: {
  songId: string;
  tagIds: string[];
}): Promise<{ ok?: true; error?: string }> {
  const admin = await requireLeader();
  const parsed = z
    .object({ songId: z.uuid(), tagIds: z.array(z.uuid()).max(20) })
    .safeParse(input);
  if (!parsed.success) return { error: "Dados inválidos." };
  const db = getDb();
  const [songRow] = await db
    .select({ id: song.id })
    .from(song)
    .where(
      and(
        eq(song.id, parsed.data.songId),
        eq(song.organizationId, admin.organizationId),
      ),
    )
    .limit(1);
  if (!songRow) return { error: "Música não encontrada." };
  const validTags =
    parsed.data.tagIds.length > 0
      ? await db
          .select({ id: songTag.id })
          .from(songTag)
          .where(eq(songTag.organizationId, admin.organizationId))
      : [];
  const validIds = new Set(validTags.map((tag) => tag.id));
  const tagIds = parsed.data.tagIds.filter((id) => validIds.has(id));
  await db.transaction(async (tx) => {
    await tx
      .delete(songTagLink)
      .where(eq(songTagLink.songId, parsed.data.songId));
    if (tagIds.length > 0) {
      await tx
        .insert(songTagLink)
        .values(tagIds.map((tagId) => ({ songId: parsed.data.songId, tagId })))
        .onConflictDoNothing();
    }
  });
  invalidateOfficialSongsCache();
  invalidateExternalSongsCache();
  revalidatePath("/repertorio");
  return { ok: true };
}
