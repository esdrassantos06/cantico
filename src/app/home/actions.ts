"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  canManageOrganization,
  requireAdmin,
  requireLeader,
  requireUser,
} from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { songSuggestion } from "@/lib/db/schema";
import { saveGivingOptions, saveHomeNotice } from "@/lib/home/settings";
import {
  notifySongSuggestionCreated,
  notifySongSuggestionRemoved,
} from "@/lib/notifications/service";
import { canUseWorshipTools } from "@/lib/organizations/ministry";
import { recordAudit } from "@/lib/security/audit";
import {
  RATE_LIMIT_RULES,
  consumeRateLimit,
  rateLimitErrorMessage,
} from "@/lib/security/rate-limit";

export type HomeActionState = { ok?: true; error?: string };

const WORSHIP_CONTEXT_ERROR =
  "As sugestões de louvores estão disponíveis apenas no contexto do ministério de Louvor.";

export async function updateHomeNoticeAction(input: {
  notice: string;
}): Promise<HomeActionState> {
  const user = await requireLeader();
  const parsed = z.object({ notice: z.string().max(500) }).safeParse(input);
  if (!parsed.success) return { error: "Aviso inválido." };
  await saveHomeNotice(user.organizationId, parsed.data.notice);
  await recordAudit({
    actorUserId: user.id,
    organizationId: user.organizationId,
    action: "home.notice.update",
    entityType: "organization",
    entityId: user.organizationId,
    metadata: { empty: !parsed.data.notice.trim() },
  });
  revalidatePath("/");
  return { ok: true };
}

export async function updateGivingOptionsAction(input: {
  options: { method: string; details: string }[];
}): Promise<HomeActionState> {
  const admin = await requireAdmin();
  const parsed = z
    .object({
      options: z
        .array(
          z.object({
            method: z
              .string()
              .trim()
              .min(1, "Nome do método obrigatório.")
              .max(80),
            details: z
              .string()
              .trim()
              .min(1, "Informe os dados do método (ex.: IBAN ou chave PIX).")
              .max(300),
          }),
        )
        .max(10, "Máximo de 10 opções."),
    })
    .safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }
  await saveGivingOptions(admin.organizationId, parsed.data.options);
  await recordAudit({
    actorUserId: admin.id,
    organizationId: admin.organizationId,
    action: "home.giving.update",
    entityType: "organization",
    entityId: admin.organizationId,
    metadata: { count: parsed.data.options.length },
  });
  revalidatePath("/");
  revalidatePath("/admin/configuracoes");
  return { ok: true };
}

export async function submitSongSuggestionAction(
  formData: FormData,
): Promise<HomeActionState> {
  const user = await requireUser();
  if (!canUseWorshipTools(user)) return { error: WORSHIP_CONTEXT_ERROR };
  const parsed = z
    .object({
      title: z.string().trim().min(2, "Informe o título da música.").max(160),
      artist: z.string().trim().max(160).optional(),
      link: z
        .union([z.literal(""), z.url("Informe um link válido.").max(2048)])
        .optional(),
      note: z.string().trim().max(300).optional(),
    })
    .safeParse({
      title: formData.get("title"),
      artist: formData.get("artist") ?? "",
      link: formData.get("link") ?? "",
      note: formData.get("note") ?? "",
    });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }
  const limit = await consumeRateLimit(
    `song-suggestion:${user.id}`,
    RATE_LIMIT_RULES.serverAction,
  );
  if (!limit.allowed) {
    return { error: rateLimitErrorMessage(limit.retryAfterSeconds ?? 60) };
  }
  await getDb()
    .insert(songSuggestion)
    .values({
      organizationId: user.organizationId,
      userId: user.id,
      title: parsed.data.title,
      artist: parsed.data.artist || null,
      link: parsed.data.link || null,
      note: parsed.data.note || null,
    });
  await notifySongSuggestionCreated({
    organizationId: user.organizationId,
    actorUserId: user.id,
  });
  revalidatePath("/");
  return { ok: true };
}

export async function deleteSongSuggestionAction(input: {
  suggestionId: string;
}): Promise<HomeActionState> {
  const user = await requireUser();
  if (!canUseWorshipTools(user)) return { error: WORSHIP_CONTEXT_ERROR };
  const parsed = z.object({ suggestionId: z.uuid() }).safeParse(input);
  if (!parsed.success) return { error: "Sugestão inválida." };
  const limit = await consumeRateLimit(
    `song-suggestion-delete:${user.id}`,
    RATE_LIMIT_RULES.serverAction,
  );
  if (!limit.allowed) {
    return { error: rateLimitErrorMessage(limit.retryAfterSeconds ?? 60) };
  }
  const canManage = canManageOrganization(user);
  const deleted = await getDb()
    .delete(songSuggestion)
    .where(
      and(
        eq(songSuggestion.id, parsed.data.suggestionId),
        eq(songSuggestion.organizationId, user.organizationId),
        canManage ? undefined : eq(songSuggestion.userId, user.id),
      ),
    )
    .returning({ id: songSuggestion.id, userId: songSuggestion.userId });
  if (deleted.length === 0) return { error: "Sugestão não encontrada." };
  await recordAudit({
    actorUserId: user.id,
    organizationId: user.organizationId,
    action: "home.suggestion.delete",
    entityType: "song_suggestion",
    entityId: parsed.data.suggestionId,
  });
  const ownerId = deleted[0]?.userId;
  if (ownerId) {
    await notifySongSuggestionRemoved({
      organizationId: user.organizationId,
      recipientUserId: ownerId,
      actorUserId: user.id,
    });
  }
  revalidatePath("/");
  return { ok: true };
}

export async function clearSongSuggestionsAction(): Promise<HomeActionState> {
  const user = await requireLeader();
  if (!canUseWorshipTools(user)) return { error: WORSHIP_CONTEXT_ERROR };
  const limit = await consumeRateLimit(
    `song-suggestion-clear:${user.id}`,
    RATE_LIMIT_RULES.serverAction,
  );
  if (!limit.allowed) {
    return { error: rateLimitErrorMessage(limit.retryAfterSeconds ?? 60) };
  }
  const removed = await getDb()
    .delete(songSuggestion)
    .where(eq(songSuggestion.organizationId, user.organizationId))
    .returning({ id: songSuggestion.id, userId: songSuggestion.userId });
  await recordAudit({
    actorUserId: user.id,
    organizationId: user.organizationId,
    action: "home.suggestion.clear",
    entityType: "organization",
    entityId: user.organizationId,
    metadata: { removed: removed.length },
  });
  const owners = Array.from(
    new Set(removed.map((item) => item.userId).filter(Boolean)),
  );
  for (const ownerId of owners) {
    await notifySongSuggestionRemoved({
      organizationId: user.organizationId,
      recipientUserId: ownerId,
      actorUserId: user.id,
    });
  }
  revalidatePath("/");
  return { ok: true };
}
