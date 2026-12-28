"use server";

import { and, asc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { updateNameSchema } from "@/lib/auth/policy";
import { getDb } from "@/lib/db";
import {
  event,
  eventMinister,
  organization,
  organizationMember,
  pushSubscription,
  song,
  songSuggestion,
  user,
  userAvatar,
  userInstrumentTag,
  userPresence,
  userSongPreference,
} from "@/lib/db/schema";
import { instrumentTagsSchema } from "@/lib/events/policy";
import { parseAvatarConfig, type AvatarConfig } from "@/lib/avatar/config";

export type PersonalDataExport = {
  exportedAt: string;
  profile: {
    id: string;
    name: string;
    bio: string | null;
    email: string;
    role: string;
    createdAt: string;
    updatedAt: string;
  };
  avatar: AvatarConfig;
  instrumentTags: string[];
  ministries: string[];
  songPreferences: {
    songId: string;
    title: string;
    mainArtist: string;
    preferredKey: string;
    updatedAt: string;
  }[];
  eventParticipations: {
    eventId: string;
    eventName: string;
    eventDate: string;
    status: string;
    assignment: string;
    isMinister: boolean;
  }[];
  pushSubscriptions: {
    id: string;
    deviceLabel: string | null;
    createdAt: string;
    lastUsedAt: string | null;
    revokedAt: string | null;
  }[];
  songSuggestions: {
    id: string;
    title: string;
    artist: string | null;
    link: string | null;
    note: string | null;
    createdAt: string;
  }[];
  presence: { lastSeenAt: string } | null;
};

export async function exportPersonalDataAction(): Promise<
  { ok: true; filename: string; data: PersonalDataExport } | { error: string }
> {
  const currentUser = await requireUser();
  const db = getDb();
  const [profile] = await db
    .select({
      id: user.id,
      name: user.name,
      bio: user.bio,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    })
    .from(user)
    .where(eq(user.id, currentUser.id))
    .limit(1);
  if (!profile) return { error: "Perfil não encontrado." };

  const [
    avatarRows,
    tags,
    ministries,
    preferences,
    participations,
    subscriptions,
    suggestions,
    presenceRows,
  ] = await Promise.all([
    db
      .select({ config: userAvatar.config })
      .from(userAvatar)
      .where(eq(userAvatar.userId, currentUser.id))
      .limit(1),
    db
      .select({ tag: userInstrumentTag.tag })
      .from(userInstrumentTag)
      .where(eq(userInstrumentTag.userId, currentUser.id))
      .orderBy(asc(userInstrumentTag.tag)),
    db
      .select({ name: organization.name })
      .from(organizationMember)
      .innerJoin(
        organization,
        eq(organization.id, organizationMember.organizationId),
      )
      .where(
        and(
          eq(organizationMember.userId, currentUser.id),
          eq(organization.parentId, currentUser.organizationId),
        ),
      )
      .orderBy(asc(organization.name)),
    db
      .select({
        songId: userSongPreference.songId,
        title: song.title,
        mainArtist: song.mainArtist,
        preferredKey: userSongPreference.preferredKey,
        updatedAt: userSongPreference.updatedAt,
      })
      .from(userSongPreference)
      .innerJoin(song, eq(song.id, userSongPreference.songId))
      .where(eq(userSongPreference.userId, currentUser.id))
      .orderBy(asc(song.title)),
    db
      .select({
        eventId: event.id,
        eventName: event.name,
        eventDate: event.eventDate,
        status: event.status,
        assignment: eventMinister.assignment,
        isMinister: eventMinister.isMinister,
      })
      .from(eventMinister)
      .innerJoin(event, eq(event.id, eventMinister.eventId))
      .where(eq(eventMinister.userId, currentUser.id))
      .orderBy(asc(event.eventDate), asc(event.name)),
    db
      .select({
        id: pushSubscription.id,
        deviceLabel: pushSubscription.deviceLabel,
        createdAt: pushSubscription.createdAt,
        lastUsedAt: pushSubscription.lastUsedAt,
        revokedAt: pushSubscription.revokedAt,
      })
      .from(pushSubscription)
      .where(eq(pushSubscription.userId, currentUser.id))
      .orderBy(asc(pushSubscription.createdAt)),
    db
      .select({
        id: songSuggestion.id,
        title: songSuggestion.title,
        artist: songSuggestion.artist,
        link: songSuggestion.link,
        note: songSuggestion.note,
        createdAt: songSuggestion.createdAt,
      })
      .from(songSuggestion)
      .where(eq(songSuggestion.userId, currentUser.id))
      .orderBy(asc(songSuggestion.createdAt)),
    db
      .select({ lastSeenAt: userPresence.lastSeenAt })
      .from(userPresence)
      .where(eq(userPresence.userId, currentUser.id))
      .limit(1),
  ]);

  const data: PersonalDataExport = {
    exportedAt: new Date().toISOString(),
    profile: {
      ...profile,
      createdAt: profile.createdAt.toISOString(),
      updatedAt: profile.updatedAt.toISOString(),
    },
    avatar: parseAvatarConfig(avatarRows[0]?.config),
    instrumentTags: tags.map((item) => item.tag),
    ministries: ministries.map((item) => item.name),
    songPreferences: preferences.map((item) => ({
      ...item,
      updatedAt: item.updatedAt.toISOString(),
    })),
    eventParticipations: participations,
    pushSubscriptions: subscriptions.map((item) => ({
      ...item,
      createdAt: item.createdAt.toISOString(),
      lastUsedAt: item.lastUsedAt?.toISOString() ?? null,
      revokedAt: item.revokedAt?.toISOString() ?? null,
    })),
    songSuggestions: suggestions.map((item) => ({
      ...item,
      createdAt: item.createdAt.toISOString(),
    })),
    presence: presenceRows[0]
      ? { lastSeenAt: presenceRows[0].lastSeenAt.toISOString() }
      : null,
  };

  return {
    ok: true,
    filename: `cantico-dados-pessoais-${new Date().toISOString().slice(0, 10)}.json`,
    data,
  };
}

export async function updateProfileNameAction(
  input: unknown,
): Promise<{ ok?: boolean; error?: string; success?: string }> {
  const currentUser = await requireUser();
  const parsed = updateNameSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  await getDb()
    .update(user)
    .set({ name: parsed.data.name.trim() })
    .where(eq(user.id, currentUser.id));
  revalidatePath("/perfil");
  revalidatePath("/");
  revalidatePath("/eventos");
  revalidatePath("/agenda");
  revalidatePath("/historico");
  return { ok: true, success: "Nome atualizado." };
}

const profileBioSchema = z.object({
  bio: z
    .string()
    .trim()
    .max(100, "A descrição pode ter no máximo 100 caracteres."),
});

export async function updateProfileBioAction(input: unknown): Promise<{
  ok?: boolean;
  bio?: string | null;
  error?: string;
  success?: string;
}> {
  const currentUser = await requireUser();
  const parsed = profileBioSchema.safeParse(input);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Descrição inválida.",
    };
  }
  const bio = parsed.data.bio || null;
  await getDb().update(user).set({ bio }).where(eq(user.id, currentUser.id));
  revalidatePath("/");
  revalidatePath("/perfil");
  revalidatePath("/membros", "layout");
  return { ok: true, bio, success: "Descrição atualizada." };
}

export async function updateInstrumentTagsAction(
  tags: string[],
): Promise<{ ok?: boolean; error?: string }> {
  const currentUser = await requireUser();
  const parsed = instrumentTagsSchema.safeParse(tags);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const db = getDb();
  await db.transaction(async (tx) => {
    await tx
      .delete(userInstrumentTag)
      .where(eq(userInstrumentTag.userId, currentUser.id));
    if (parsed.data.length > 0) {
      await tx.insert(userInstrumentTag).values(
        parsed.data.map((tag) => ({
          userId: currentUser.id,
          tag,
        })),
      );
    }
  });

  revalidatePath("/perfil");
  revalidatePath("/admin/membros");
  return { ok: true };
}
