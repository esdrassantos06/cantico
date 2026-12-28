"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import {
  invalidateExternalSongsCache,
  invalidateOfficialSongsCache,
} from "@/lib/cache";
import { requireLeader, requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { song, songVersion, userSongPreference } from "@/lib/db/schema";
import {
  createSongSchema,
  createVersionSchema,
  parseBpm,
  setPreferenceSchema,
  songDetailsSchema,
  updateVersionSchema,
  type SongBank,
} from "@/lib/repertoire/policy";

function textField(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function invalidateBankCache(bank: SongBank, songId?: string): void {
  if (bank === "official") {
    invalidateOfficialSongsCache(songId);
  } else {
    invalidateExternalSongsCache(songId);
  }
}

export type SongFormState = {
  error?: string;
  success?: string;
  songId?: string;
};

export async function createSongAction(
  input: unknown,
): Promise<SongFormState> {
  const admin = await requireLeader();
  const parsed = createSongSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const db = getDb();
  let songId = "";
  await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(song)
      .values({
        organizationId: admin.organizationId,
        bank: parsed.data.bank,
        title: parsed.data.title.trim(),
        mainArtist: parsed.data.mainArtist.trim(),
        originalKey: parsed.data.originalKey || null,
        bpm: parseBpm(parsed.data.bpm),
        chordsUrl: parsed.data.chordsUrl?.trim() || null,
        chordsVerified: parsed.data.chordsVerified ?? false,
        createdBy: admin.id,
      })
      .returning({ id: song.id });
    songId = created.id;
    await tx.insert(songVersion).values({
      songId: created.id,
      label: "Original",
      url: parsed.data.versionUrl.trim(),
    });
  });

  invalidateBankCache(parsed.data.bank, songId);
  revalidatePath("/repertorio");
  return { success: "Música criada.", songId };
}

export async function updateSongAction(
  input: unknown,
): Promise<SongFormState> {
  const admin = await requireLeader();
  const parsed = songDetailsSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const db = getDb();
  const [existing] = await db
    .select({ id: song.id, bank: song.bank })
    .from(song)
    .where(
      and(
        eq(song.id, parsed.data.id),
        eq(song.organizationId, admin.organizationId),
      ),
    )
    .limit(1);
  if (!existing) return { error: "Música não encontrada." };

  await db
    .update(song)
    .set({
      bank: parsed.data.bank,
      title: parsed.data.title.trim(),
      mainArtist: parsed.data.mainArtist.trim(),
      originalKey: parsed.data.originalKey || null,
      bpm: parseBpm(parsed.data.bpm),
      chordsUrl: parsed.data.chordsUrl?.trim() || null,
      chordsVerified: parsed.data.chordsVerified ?? false,
    })
    .where(
      and(
        eq(song.id, parsed.data.id),
        eq(song.organizationId, admin.organizationId),
      ),
    );

  invalidateBankCache(existing.bank, parsed.data.id);
  if (existing.bank !== parsed.data.bank) {
    invalidateBankCache(parsed.data.bank, parsed.data.id);
  }
  revalidatePath("/repertorio");
  revalidatePath(`/repertorio/${parsed.data.id}`);
  return { success: "Música atualizada." };
}

export async function addVersionAction(
  input: unknown,
): Promise<SongFormState> {
  const admin = await requireLeader();
  const parsed = createVersionSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const db = getDb();
  const [existing] = await db
    .select({ id: song.id, bank: song.bank })
    .from(song)
    .where(
      and(
        eq(song.id, parsed.data.songId),
        eq(song.organizationId, admin.organizationId),
      ),
    )
    .limit(1);
  if (!existing) return { error: "Música não encontrada." };

  const [duplicateVersion] = await db
    .select({ id: songVersion.id })
    .from(songVersion)
    .where(
      and(
        eq(songVersion.songId, parsed.data.songId),
        eq(songVersion.url, parsed.data.url.trim()),
      ),
    )
    .limit(1);
  if (duplicateVersion) {
    return { error: "Esta versão já está cadastrada para esta música." };
  }

  await db.insert(songVersion).values({
    songId: parsed.data.songId,
    label: parsed.data.label?.trim() || null,
    performer: parsed.data.performer?.trim() || null,
    url: parsed.data.url.trim(),
  });

  invalidateBankCache(existing.bank, parsed.data.songId);
  revalidatePath("/repertorio");
  revalidatePath(`/repertorio/${parsed.data.songId}`);
  return { success: "Versão adicionada." };
}

export async function updateVersionAction(
  input: unknown,
): Promise<SongFormState> {
  const admin = await requireLeader();
  const parsed = updateVersionSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const db = getDb();
  const [existingSong] = await db
    .select({ id: song.id, bank: song.bank })
    .from(song)
    .where(
      and(
        eq(song.id, parsed.data.songId),
        eq(song.organizationId, admin.organizationId),
      ),
    )
    .limit(1);
  if (!existingSong) return { error: "Música não encontrada." };

  const [existingVersion] = await db
    .select({ id: songVersion.id })
    .from(songVersion)
    .where(
      and(
        eq(songVersion.id, parsed.data.versionId),
        eq(songVersion.songId, parsed.data.songId),
      ),
    )
    .limit(1);
  if (!existingVersion) return { error: "Versão não encontrada." };

  const url = parsed.data.url.trim();
  const [duplicateVersion] = await db
    .select({ id: songVersion.id })
    .from(songVersion)
    .where(
      and(
        eq(songVersion.songId, parsed.data.songId),
        eq(songVersion.url, url),
        ne(songVersion.id, parsed.data.versionId),
      ),
    )
    .limit(1);
  if (duplicateVersion) {
    return { error: "Esta versão já está cadastrada para esta música." };
  }

  await db
    .update(songVersion)
    .set({
      label: parsed.data.label?.trim() || null,
      performer: parsed.data.performer?.trim() || null,
      url,
    })
    .where(
      and(
        eq(songVersion.id, parsed.data.versionId),
        eq(songVersion.songId, parsed.data.songId),
      ),
    );

  invalidateBankCache(existingSong.bank, parsed.data.songId);
  revalidatePath("/repertorio");
  revalidatePath(`/repertorio/${parsed.data.songId}`);
  return { success: "Versão atualizada." };
}

export async function deleteVersionAction(
  formData: FormData,
): Promise<SongFormState> {
  const admin = await requireLeader();
  const songId = textField(formData, "songId");
  const versionId = textField(formData, "versionId");
  if (!songId || !versionId) return { error: "Dados inválidos." };

  const db = getDb();
  const [existing] = await db
    .select({ id: song.id, bank: song.bank })
    .from(song)
    .where(
      and(
        eq(song.id, songId),
        eq(song.organizationId, admin.organizationId),
      ),
    )
    .limit(1);
  if (!existing) return { error: "Música não encontrada." };

  const [removed] = await db
    .delete(songVersion)
    .where(and(eq(songVersion.id, versionId), eq(songVersion.songId, songId)))
    .returning({ id: songVersion.id });
  if (!removed) return { error: "Versão não encontrada." };

  invalidateBankCache(existing.bank, songId);
  revalidatePath("/repertorio");
  revalidatePath(`/repertorio/${songId}`);
  return { success: "Versão removida." };
}

export async function deleteSongAction(
  formData: FormData,
): Promise<SongFormState> {
  const admin = await requireLeader();
  const songId = textField(formData, "songId");
  if (!songId) return { error: "Dados inválidos." };

  const db = getDb();
  const [existing] = await db
    .select({ id: song.id, bank: song.bank })
    .from(song)
    .where(
      and(
        eq(song.id, songId),
        eq(song.organizationId, admin.organizationId),
      ),
    )
    .limit(1);
  if (!existing) return { error: "Música não encontrada." };

  await db.delete(song).where(
      and(
        eq(song.id, songId),
        eq(song.organizationId, admin.organizationId),
      ),
    );
  invalidateBankCache(existing.bank, songId);
  revalidatePath("/repertorio");
  return { success: "Música excluída." };
}

export async function setPreferredKeyAction(input: {
  songId: string;
  key: string | null;
}): Promise<{ ok?: boolean; error?: string }> {
  const user = await requireUser();
  const parsed = setPreferenceSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const db = getDb();
  const [existing] = await db
    .select({ id: song.id })
    .from(song)
    .where(
      and(
        eq(song.id, parsed.data.songId),
        eq(song.organizationId, user.organizationId),
      ),
    )
    .limit(1);
  if (!existing) return { error: "Música não encontrada." };

  if (parsed.data.key === null) {
    await db
      .delete(userSongPreference)
      .where(
        and(
          eq(userSongPreference.userId, user.id),
          eq(userSongPreference.songId, parsed.data.songId),
        ),
      );
  } else {
    await db
      .insert(userSongPreference)
      .values({
        userId: user.id,
        songId: parsed.data.songId,
        preferredKey: parsed.data.key,
      })
      .onConflictDoUpdate({
        target: [userSongPreference.userId, userSongPreference.songId],
        set: { preferredKey: parsed.data.key, updatedAt: new Date() },
      });
  }

  revalidatePath("/repertorio");
  revalidatePath("/perfil");
  return { ok: true };
}
