"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import {
  invalidateExternalSongsCache,
  invalidateOfficialSongsCache,
} from "@/lib/cache";
import { getDb } from "@/lib/db";
import { song, songVersion } from "@/lib/db/schema";
import { parseServerEnv } from "@/lib/env";
import {
  analyzeImportItems,
  fetchPlaylistTracks,
  type ImportedTrack,
  type SongIdentity,
} from "@/lib/repertoire/import";
import {
  bulkImportSchema,
  importDraftItemSchema,
} from "@/lib/repertoire/policy";

export type PreviewImportItem = ImportedTrack & { issues: string[] };

async function getExistingIdentities(): Promise<SongIdentity[]> {
  const rows = await getDb()
    .select({
      title: song.title,
      mainArtist: song.mainArtist,
      versionUrl: songVersion.url,
    })
    .from(song)
    .leftJoin(songVersion, eq(songVersion.songId, song.id));
  return rows
    .filter((row): row is SongIdentity => Boolean(row.versionUrl))
    .map((row) => ({
      title: row.title,
      mainArtist: row.mainArtist,
      versionUrl: row.versionUrl,
    }));
}

async function verifyItems(
  items: ImportedTrack[],
): Promise<PreviewImportItem[]> {
  const existing = await getExistingIdentities();
  const analysis = analyzeImportItems(items, existing);
  return items.map((item, index) => ({
    ...item,
    issues: analysis[index]?.issues ?? [],
  }));
}

export async function previewPlaylistAction(input: {
  url: string;
}): Promise<
  | { error: string }
  | {
      provider: "youtube" | "spotify";
      items: PreviewImportItem[];
    }
> {
  await requireAdmin();
  const parsed = z
    .object({ url: z.string().url().max(2048) })
    .safeParse(input);
  if (!parsed.success) return { error: "Informe uma URL de playlist válida." };
  try {
    const env = parseServerEnv();
    const { provider, tracks } = await fetchPlaylistTracks(parsed.data.url, env);
    if (tracks.length === 0) {
      return { error: "A playlist não tem músicas ou não está pública." };
    }
    return { provider, items: await verifyItems(tracks) };
  } catch (caught) {
    return {
      error:
        caught instanceof Error
          ? caught.message
          : "Não foi possível ler a playlist.",
    };
  }
}

export async function verifyImportItemsAction(input: {
  items: ImportedTrack[];
}): Promise<{ error: string } | { items: PreviewImportItem[] }> {
  await requireAdmin();
  const parsed = z
    .object({ items: z.array(importDraftItemSchema) })
    .safeParse(input);
  if (!parsed.success) return { error: "Lista inválida." };
  const items = parsed.data.items.map((item) => ({
    title: item.title,
    mainArtist: item.mainArtist,
    versionUrl: item.versionUrl,
    originalKey: item.originalKey ?? "",
    chordsUrl: item.chordsUrl ?? "",
  }));
  return { items: await verifyItems(items) };
}

export async function importSongsAction(input: {
  bank: "official" | "external";
  items: PreviewImportItem[];
}): Promise<
  { error: string; items?: PreviewImportItem[] } | { success: string }
> {
  const admin = await requireAdmin();
  const parsed = bulkImportSchema.safeParse({
    bank: input.bank,
    items: input.items.map((item) => ({
      title: item.title.trim(),
      mainArtist: item.mainArtist.trim(),
      versionUrl: item.versionUrl.trim(),
      originalKey: item.originalKey || undefined,
      chordsUrl: item.chordsUrl?.trim() || undefined,
    })),
  });
  if (!parsed.success) {
    const items = await verifyItems(
      input.items.map((item) => ({
        title: item.title,
        mainArtist: item.mainArtist,
        versionUrl: item.versionUrl,
        originalKey: item.originalKey ?? "",
        chordsUrl: item.chordsUrl ?? "",
      })),
    );
    return {
      error: parsed.error.issues[0]?.message ?? "Dados inválidos.",
      items,
    };
  }
  const checkedItems = await verifyItems(parsed.data.items.map((item) => ({
    title: item.title,
    mainArtist: item.mainArtist,
    versionUrl: item.versionUrl,
    originalKey: item.originalKey ?? "",
    chordsUrl: item.chordsUrl ?? "",
  })));
  if (checkedItems.some((item) => item.issues.length > 0)) {
    return {
      error: "Corrija os itens assinalados antes de importar.",
      items: checkedItems,
    };
  }

  const db = getDb();
  const createdIds: string[] = [];
  await db.transaction(async (tx) => {
    for (const item of parsed.data.items) {
      const [created] = await tx
        .insert(song)
        .values({
          bank: parsed.data.bank,
          title: item.title.trim(),
          mainArtist: item.mainArtist.trim(),
          originalKey: item.originalKey || null,
          chordsUrl: item.chordsUrl?.trim() || null,
          chordsVerified: false,
          createdBy: admin.id,
        })
        .returning({ id: song.id });
      createdIds.push(created.id);
      await tx.insert(songVersion).values({
        songId: created.id,
        label: "Original",
        url: item.versionUrl.trim(),
      });
    }
  });

  for (const id of createdIds) {
    if (parsed.data.bank === "official") invalidateOfficialSongsCache(id);
    else invalidateExternalSongsCache(id);
  }
  revalidatePath("/repertorio");
  return { success: `${parsed.data.items.length} música(s) importada(s).` };
}
