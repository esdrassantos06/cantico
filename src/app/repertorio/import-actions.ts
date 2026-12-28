"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireLeader } from "@/lib/auth/session";
import {
  invalidateExternalSongsCache,
  invalidateOfficialSongsCache,
} from "@/lib/cache";
import { getDb } from "@/lib/db";
import { song, songVersion } from "@/lib/db/schema";
import { parseServerEnv } from "@/lib/env";
import { parseSongsCsv } from "@/lib/repertoire/csv";
import {
  RATE_LIMIT_RULES,
  consumeRateLimit,
  rateLimitErrorMessage,
} from "@/lib/security/rate-limit";
import { recordAudit } from "@/lib/security/audit";
import {
  analyzeImportItems,
  fetchImportTracks,
  type ImportedTrack,
  type SongIdentity,
} from "@/lib/repertoire/import";
import {
  bulkImportSchema,
  importDraftItemSchema,
} from "@/lib/repertoire/policy";

export type PreviewImportItem = ImportedTrack & {
  issues: string[];
  chordsVerified: boolean;
};

async function getExistingIdentities(
  organizationId: string,
): Promise<SongIdentity[]> {
  const rows = await getDb()
    .select({
      title: song.title,
      mainArtist: song.mainArtist,
      versionUrl: songVersion.url,
    })
    .from(song)
    .leftJoin(songVersion, eq(songVersion.songId, song.id))
    .where(eq(song.organizationId, organizationId));
  return rows
    .filter((row): row is SongIdentity => Boolean(row.versionUrl))
    .map((row) => ({
      title: row.title,
      mainArtist: row.mainArtist,
      versionUrl: row.versionUrl,
    }));
}

async function verifyItems(
  items: (ImportedTrack & { chordsVerified?: boolean })[],
  organizationId: string,
): Promise<PreviewImportItem[]> {
  const existing = await getExistingIdentities(organizationId);
  const analysis = analyzeImportItems(items, existing);
  return items.map((item, index) => ({
    ...item,
    chordsVerified: item.chordsVerified ?? false,
    issues: analysis[index]?.issues ?? [],
  }));
}

export async function previewImportAction(input: { url: string }): Promise<
  | { error: string }
  | {
      provider: "youtube" | "spotify";
      items: PreviewImportItem[];
    }
> {
  const admin = await requireLeader();
  const parsed = z.object({ url: z.url().max(2048) }).safeParse(input);
  if (!parsed.success) {
    return { error: "Informe um link de música ou playlist válido." };
  }
  try {
    const env = parseServerEnv();
    const { provider, tracks } = await fetchImportTracks(parsed.data.url, env);
    if (tracks.length === 0) {
      return { error: "Não foi possível encontrar músicas neste link." };
    }
    return {
      provider,
      items: await verifyItems(tracks, admin.organizationId),
    };
  } catch (caught) {
    return {
      error:
        caught instanceof Error
          ? caught.message
          : "Não foi possível ler o link.",
    };
  }
}

export async function verifyImportItemsAction(input: {
  items: ImportedTrack[];
}): Promise<{ error: string } | { items: PreviewImportItem[] }> {
  const admin = await requireLeader();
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
    chordsVerified: item.chordsVerified ?? false,
  }));
  return { items: await verifyItems(items, admin.organizationId) };
}

export async function importSongsAction(input: {
  bank: "official" | "external";
  items: PreviewImportItem[];
}): Promise<
  { error: string; items?: PreviewImportItem[] } | { success: string }
> {
  const admin = await requireLeader();
  const parsed = bulkImportSchema.safeParse({
    bank: input.bank,
    items: input.items.map((item) => ({
      title: item.title.trim(),
      mainArtist: item.mainArtist.trim(),
      versionUrl: item.versionUrl.trim(),
      originalKey: item.originalKey || undefined,
      chordsUrl: item.chordsUrl?.trim() || undefined,
      chordsVerified: item.chordsVerified ?? false,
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
        chordsVerified: item.chordsVerified ?? false,
      })),
      admin.organizationId,
    );
    return {
      error: parsed.error.issues[0]?.message ?? "Dados inválidos.",
      items,
    };
  }
  const checkedItems = await verifyItems(
    parsed.data.items.map((item) => ({
      title: item.title,
      mainArtist: item.mainArtist,
      versionUrl: item.versionUrl,
      originalKey: item.originalKey ?? "",
      chordsUrl: item.chordsUrl ?? "",
      chordsVerified: item.chordsVerified ?? false,
    })),
    admin.organizationId,
  );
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
          organizationId: admin.organizationId,
          bank: parsed.data.bank,
          title: item.title.trim(),
          mainArtist: item.mainArtist.trim(),
          originalKey: item.originalKey || null,
          chordsUrl: item.chordsUrl?.trim() || null,
          chordsVerified: item.chordsVerified ?? false,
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
  await recordAudit({
    actorUserId: admin.id,
    action: "repertoire.import",
    entityType: "song",
    entityId: null,
    metadata: {
      bank: parsed.data.bank,
      count: parsed.data.items.length,
      songIds: createdIds,
    },
  });
  revalidatePath("/repertorio");
  return { success: `${parsed.data.items.length} música(s) importada(s).` };
}

export async function previewCsvAction(input: {
  csv: string;
}): Promise<
  { error: string } | { items: PreviewImportItem[]; warnings: string[] }
> {
  const admin = await requireLeader();
  const parsed = z
    .object({ csv: z.string().min(1, "O ficheiro está vazio.").max(2_000_000) })
    .safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "CSV inválido." };
  }
  const limit = await consumeRateLimit(
    `repertoire-import-csv:${admin.id}`,
    RATE_LIMIT_RULES.repertoireImportCsv,
  );
  if (!limit.allowed) {
    return {
      error: rateLimitErrorMessage(limit.retryAfterSeconds ?? 60),
    };
  }
  const { items: csvItems, errors } = parseSongsCsv(parsed.data.csv);
  if (csvItems.length === 0) {
    return { error: errors[0] ?? "Nenhuma música encontrada no CSV." };
  }
  const verified = await verifyItems(
    csvItems.map((item) => ({
      title: item.title,
      mainArtist: item.mainArtist,
      versionUrl: item.versionUrl,
      originalKey: item.originalKey,
      chordsUrl: item.chordsUrl ?? "",
      chordsVerified: item.chordsVerified,
    })),
    admin.organizationId,
  );
  const items = verified.map((item, index) => ({
    ...item,
    issues: Array.from(
      new Set([...(csvItems[index]?.issues ?? []), ...item.issues]),
    ),
  }));
  return { items, warnings: errors.slice(0, 3) };
}
