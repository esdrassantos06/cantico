"use server";

import { and, asc, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import {
  invalidateExternalSongsCache,
  invalidateOfficialSongsCache,
} from "@/lib/cache";
import { requireLeader, requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { notifySongSuggestionAdded } from "@/lib/notifications/service";
import { recordAudit } from "@/lib/security/audit";
import {
  song,
  songSuggestion,
  songVersion,
  userSongPreference,
} from "@/lib/db/schema";
import {
  createSongSchema,
  createVersionSchema,
  parseBpm,
  primaryVersionUrl,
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

export async function createSongAction(input: unknown): Promise<SongFormState> {
  const admin = await requireLeader();
  const parsed = createSongSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const db = getDb();
  let songId = "";
  let removedSuggestion = false;
  let suggestionOwnerId: string | null = null;
  await db.transaction(async (tx) => {
    const first = parsed.data.version;
    const [created] = await tx
      .insert(song)
      .values({
        organizationId: admin.organizationId,
        bank: parsed.data.bank,
        title: parsed.data.title.trim(),
        mainArtist: parsed.data.mainArtist.trim(),
        originalKey:
          parsed.data.originalKey || first?.originalKey?.trim() || null,
        bpm: parseBpm(parsed.data.bpm) ?? parseBpm(first?.bpm),
        chordsUrl:
          parsed.data.chordsUrl?.trim() || first?.chordsUrl?.trim() || null,
        chordsVerified:
          parsed.data.chordsVerified ?? first?.chordsVerified ?? false,
        createdBy: admin.id,
      })
      .returning({ id: song.id });
    songId = created.id;
    const firstUrl = primaryVersionUrl({
      youtubeUrl: first?.youtubeUrl,
      youtubeMusicUrl: first?.youtubeMusicUrl,
      spotifyUrl: first?.spotifyUrl,
      url: parsed.data.versionUrl,
    });
    await tx.insert(songVersion).values({
      songId: created.id,
      label: first?.label?.trim() || "Original",
      performer: first?.performer?.trim() || null,
      url: firstUrl,
      youtubeUrl: first?.youtubeUrl?.trim() || null,
      youtubeMusicUrl: first?.youtubeMusicUrl?.trim() || null,
      spotifyUrl: first?.spotifyUrl?.trim() || null,
      originalKey: first?.originalKey?.trim() || null,
      bpm: parseBpm(first?.bpm),
      musicalKey: first?.musicalKey?.trim() || null,
      chordsUrl: first?.chordsUrl?.trim() || null,
      chordsVerified: first?.chordsVerified ?? false,
    });
    if (parsed.data.extraVersions && parsed.data.extraVersions.length > 0) {
      await tx.insert(songVersion).values(
        parsed.data.extraVersions.map((extra) => ({
          songId: created.id,
          label: extra.label?.trim() || null,
          performer: extra.performer?.trim() || null,
          url: primaryVersionUrl({
            youtubeUrl: extra.youtubeUrl,
            youtubeMusicUrl: extra.youtubeMusicUrl,
            spotifyUrl: extra.spotifyUrl,
          }),
          youtubeUrl: extra.youtubeUrl?.trim() || null,
          youtubeMusicUrl: extra.youtubeMusicUrl?.trim() || null,
          spotifyUrl: extra.spotifyUrl?.trim() || null,
          originalKey: extra.originalKey?.trim() || null,
          bpm: parseBpm(extra.bpm),
          musicalKey: extra.musicalKey?.trim() || null,
          chordsUrl: extra.chordsUrl?.trim() || null,
          chordsVerified: extra.chordsVerified ?? false,
        })),
      );
    }
    if (parsed.data.suggestionId) {
      const deleted = await tx
        .delete(songSuggestion)
        .where(
          and(
            eq(songSuggestion.id, parsed.data.suggestionId),
            eq(songSuggestion.organizationId, admin.organizationId),
          ),
        )
        .returning({ id: songSuggestion.id, userId: songSuggestion.userId });
      removedSuggestion = deleted.length > 0;
      suggestionOwnerId = deleted[0]?.userId ?? null;
    }
  });

  if (removedSuggestion && parsed.data.suggestionId) {
    await recordAudit({
      actorUserId: admin.id,
      organizationId: admin.organizationId,
      action: "home.suggestion.add_to_repertoire",
      entityType: "song_suggestion",
      entityId: parsed.data.suggestionId,
      metadata: { songId },
    });
    if (suggestionOwnerId) {
      await notifySongSuggestionAdded({
        organizationId: admin.organizationId,
        suggestionId: parsed.data.suggestionId,
        recipientUserId: suggestionOwnerId,
        actorUserId: admin.id,
      });
    }
  }
  invalidateBankCache(parsed.data.bank, songId);
  revalidatePath("/repertorio");
  revalidatePath("/");
  return { success: "Música criada.", songId };
}

export async function updateSongAction(input: unknown): Promise<SongFormState> {
  const admin = await requireLeader();
  const parsed = songDetailsSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const db = getDb();
  const [existing] = await db
    .select({
      id: song.id,
      bank: song.bank,
      originalKey: song.originalKey,
      bpm: song.bpm,
      chordsUrl: song.chordsUrl,
      chordsVerified: song.chordsVerified,
    })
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
      originalKey:
        parsed.data.originalKey === undefined
          ? existing.originalKey
          : parsed.data.originalKey || null,
      bpm:
        parsed.data.bpm === undefined
          ? existing.bpm
          : parseBpm(parsed.data.bpm),
      chordsUrl:
        parsed.data.chordsUrl === undefined
          ? existing.chordsUrl
          : parsed.data.chordsUrl?.trim() || null,
      chordsVerified:
        parsed.data.chordsVerified === undefined
          ? existing.chordsVerified
          : parsed.data.chordsVerified,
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

export async function addVersionAction(input: unknown): Promise<SongFormState> {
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

  const url = primaryVersionUrl({
    youtubeUrl: parsed.data.youtubeUrl,
    youtubeMusicUrl: parsed.data.youtubeMusicUrl,
    spotifyUrl: parsed.data.spotifyUrl,
  });
  const [duplicateVersion] = await db
    .select({ id: songVersion.id })
    .from(songVersion)
    .where(
      and(eq(songVersion.songId, parsed.data.songId), eq(songVersion.url, url)),
    )
    .limit(1);
  if (duplicateVersion) {
    return { error: "Esta versão já está registada para esta música." };
  }

  const [createdVersion] = await db
    .insert(songVersion)
    .values({
      songId: parsed.data.songId,
      label: parsed.data.label?.trim() || null,
      performer: parsed.data.performer?.trim() || null,
      url,
      youtubeUrl: parsed.data.youtubeUrl?.trim() || null,
      youtubeMusicUrl: parsed.data.youtubeMusicUrl?.trim() || null,
      spotifyUrl: parsed.data.spotifyUrl?.trim() || null,
      originalKey: parsed.data.originalKey?.trim() || null,
      bpm: parseBpm(parsed.data.bpm),
      musicalKey: parsed.data.musicalKey?.trim() || null,
      chordsUrl: parsed.data.chordsUrl?.trim() || null,
      chordsVerified: parsed.data.chordsVerified ?? false,
    })
    .returning({ id: songVersion.id });

  const [firstVersion] = await db
    .select({ id: songVersion.id })
    .from(songVersion)
    .where(eq(songVersion.songId, parsed.data.songId))
    .orderBy(asc(songVersion.createdAt), asc(songVersion.id))
    .limit(1);
  if (createdVersion && firstVersion?.id === createdVersion.id) {
    await db
      .update(song)
      .set({
        originalKey: parsed.data.originalKey?.trim() || null,
        bpm: parseBpm(parsed.data.bpm),
        chordsUrl: parsed.data.chordsUrl?.trim() || null,
        chordsVerified: parsed.data.chordsVerified ?? false,
      })
      .where(eq(song.id, parsed.data.songId));
  }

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

  const url = primaryVersionUrl({
    youtubeUrl: parsed.data.youtubeUrl,
    youtubeMusicUrl: parsed.data.youtubeMusicUrl,
    spotifyUrl: parsed.data.spotifyUrl,
  });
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
    return { error: "Esta versão já está registada para esta música." };
  }

  const [firstVersion] = await db
    .select({ id: songVersion.id })
    .from(songVersion)
    .where(eq(songVersion.songId, parsed.data.songId))
    .orderBy(asc(songVersion.createdAt), asc(songVersion.id))
    .limit(1);

  const versionChordsUrl = parsed.data.chordsUrl?.trim() || null;
  const versionChordsVerified = parsed.data.chordsVerified ?? false;
  const versionOriginalKey = parsed.data.originalKey?.trim() || null;
  const versionBpm = parseBpm(parsed.data.bpm);

  await db
    .update(songVersion)
    .set({
      label: parsed.data.label?.trim() || null,
      performer: parsed.data.performer?.trim() || null,
      url,
      youtubeUrl: parsed.data.youtubeUrl?.trim() || null,
      youtubeMusicUrl: parsed.data.youtubeMusicUrl?.trim() || null,
      spotifyUrl: parsed.data.spotifyUrl?.trim() || null,
      originalKey: versionOriginalKey,
      bpm: versionBpm,
      musicalKey: parsed.data.musicalKey?.trim() || null,
      chordsUrl: versionChordsUrl,
      chordsVerified: versionChordsVerified,
    })
    .where(
      and(
        eq(songVersion.id, parsed.data.versionId),
        eq(songVersion.songId, parsed.data.songId),
      ),
    );

  if (firstVersion?.id === parsed.data.versionId) {
    await db
      .update(song)
      .set({
        originalKey: versionOriginalKey,
        bpm: versionBpm,
        chordsUrl: versionChordsUrl,
        chordsVerified: versionChordsVerified,
      })
      .where(eq(song.id, parsed.data.songId));
  }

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
      and(eq(song.id, songId), eq(song.organizationId, admin.organizationId)),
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
      and(eq(song.id, songId), eq(song.organizationId, admin.organizationId)),
    )
    .limit(1);
  if (!existing) return { error: "Música não encontrada." };

  await db
    .delete(song)
    .where(
      and(eq(song.id, songId), eq(song.organizationId, admin.organizationId)),
    );
  invalidateBankCache(existing.bank, songId);
  revalidatePath("/repertorio");
  return { success: "Música eliminada." };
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
