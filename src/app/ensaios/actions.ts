"use server";

import { and, eq, inArray, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireWorshipModule } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import {
  organizationMember,
  rehearsal,
  rehearsalParticipant,
} from "@/lib/db/schema";
import { notifyRehearsal } from "@/lib/notifications/service";
import { recordAudit } from "@/lib/security/audit";

export type RehearsalActionState = {
  ok?: true;
  success?: string;
  error?: string;
};

const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

const rehearsalSchema = z.object({
  id: z.uuid().optional(),
  kind: z.enum(["fixed", "extraordinary"]),
  name: z.string().trim().min(2, "Informe o nome do ensaio.").max(120),
  weekday: z.coerce.number().int().min(0).max(6).optional(),
  date: z.string().regex(datePattern, "Data inválida.").optional(),
  startTime: z.string().regex(timePattern, "Hora inválida."),
  description: z.string().trim().max(500).optional(),
  replacesRehearsalId: z.uuid().optional(),
  participantIds: z.array(z.string().min(1)).max(200),
});

function field(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function canManageKind(role: string, kind: "fixed" | "extraordinary"): boolean {
  if (role === "master" || role === "admin" || role === "leader") return true;
  return role === "minister" && kind === "extraordinary";
}

function scopeCondition(user: {
  isSuborganization: boolean;
  activeOrganizationId: string;
}) {
  return user.isSuborganization
    ? eq(rehearsal.suborganizationId, user.activeOrganizationId)
    : undefined;
}

async function validateParticipants(
  organizationId: string,
  participantIds: string[],
): Promise<{ error: string } | { ids: string[] }> {
  const unique = Array.from(new Set(participantIds));
  if (unique.length === 0) return { ids: [] };
  const rows = await getDb()
    .select({ userId: organizationMember.userId })
    .from(organizationMember)
    .where(
      and(
        eq(organizationMember.organizationId, organizationId),
        inArray(organizationMember.userId, unique),
      ),
    );
  if (rows.length !== unique.length) {
    return { error: "Escolha apenas membros deste ministério." };
  }
  return { ids: unique };
}

function parseForm(formData: FormData) {
  const raw = {
    id: field(formData, "id") || undefined,
    kind: field(formData, "kind"),
    name: field(formData, "name"),
    weekday: field(formData, "weekday")
      ? Number(field(formData, "weekday"))
      : undefined,
    date: field(formData, "date") || undefined,
    startTime: field(formData, "startTime"),
    description: field(formData, "description") || undefined,
    replacesRehearsalId: field(formData, "replacesRehearsalId") || undefined,
    participantIds: formData.getAll("participantIds").map(String),
  };
  return rehearsalSchema.safeParse(raw);
}

export async function saveRehearsalAction(
  formData: FormData,
): Promise<RehearsalActionState> {
  const user = await requireWorshipModule("rehearsals");
  const parsed = parseForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }
  const data = parsed.data;
  if (!canManageKind(user.role, data.kind)) {
    return { error: "Sem permissão para gerir este tipo de ensaio." };
  }
  if (data.kind === "fixed" && data.weekday === undefined) {
    return { error: "Escolha o dia da semana do ensaio fixo." };
  }
  if (data.kind === "extraordinary" && !data.date) {
    return { error: "Informe a data do ensaio extraordinário." };
  }
  const participants =
    data.kind === "extraordinary"
      ? await validateParticipants(
          user.activeOrganizationId,
          data.participantIds,
        )
      : { ids: [] as string[] };
  if ("error" in participants) return { error: participants.error };
  const db = getDb();
  if (data.kind === "extraordinary" && data.replacesRehearsalId && !data.id) {
    const [fixed] = await db
      .select({ id: rehearsal.id })
      .from(rehearsal)
      .where(
        and(
          eq(rehearsal.id, data.replacesRehearsalId),
          eq(rehearsal.organizationId, user.organizationId),
          scopeCondition(user),
          eq(rehearsal.kind, "fixed"),
          isNull(rehearsal.cancelledAt),
        ),
      )
      .limit(1);
    if (!fixed) return { error: "Ensaio fixo a substituir não encontrado." };
  }
  if (data.id) {
    const [existing] = await db
      .select({
        id: rehearsal.id,
        kind: rehearsal.kind,
        cancelledAt: rehearsal.cancelledAt,
      })
      .from(rehearsal)
      .where(
        and(
          eq(rehearsal.id, data.id),
          eq(rehearsal.organizationId, user.organizationId),
          scopeCondition(user),
        ),
      )
      .limit(1);
    if (!existing) return { error: "Ensaio não encontrado." };
    if (!canManageKind(user.role, existing.kind)) {
      return { error: "Sem permissão para alterar este ensaio." };
    }
    if (existing.cancelledAt) {
      return { error: "Um ensaio cancelado não pode ser editado." };
    }
    if (
      data.kind === "extraordinary" &&
      data.replacesRehearsalId &&
      data.replacesRehearsalId !== existing.id
    ) {
      const [fixed] = await db
        .select({ id: rehearsal.id })
        .from(rehearsal)
        .where(
          and(
            eq(rehearsal.id, data.replacesRehearsalId),
            eq(rehearsal.organizationId, user.organizationId),
            scopeCondition(user),
            eq(rehearsal.kind, "fixed"),
            isNull(rehearsal.cancelledAt),
          ),
        )
        .limit(1);
      if (!fixed) return { error: "Ensaio fixo a substituir não encontrado." };
    }
    await db.transaction(async (tx) => {
      await tx
        .update(rehearsal)
        .set({
          name: data.name,
          weekday: data.kind === "fixed" ? (data.weekday ?? null) : null,
          date: data.kind === "extraordinary" ? (data.date ?? null) : null,
          startTime: data.startTime,
          description: data.description || null,
          replacesRehearsalId:
            data.kind === "extraordinary"
              ? (data.replacesRehearsalId ?? null)
              : null,
          updatedAt: new Date(),
        })
        .where(eq(rehearsal.id, existing.id));
      await tx
        .delete(rehearsalParticipant)
        .where(eq(rehearsalParticipant.rehearsalId, existing.id));
      if (data.kind === "extraordinary" && participants.ids.length > 0) {
        await tx.insert(rehearsalParticipant).values(
          participants.ids.map((userId) => ({
            rehearsalId: existing.id,
            userId,
          })),
        );
      }
    });
    await notifyRehearsal({
      rehearsalId: existing.id,
      type:
        data.kind === "extraordinary" && data.replacesRehearsalId
          ? "rehearsal_replaced"
          : "rehearsal_updated",
    });
    await recordAudit({
      actorUserId: user.id,
      organizationId: user.organizationId,
      action: "rehearsal.update",
      entityType: "rehearsal",
      entityId: existing.id,
      metadata: { kind: existing.kind, name: data.name },
    });
    revalidatePath("/ensaios");
    return { ok: true, success: "Ensaio atualizado." };
  }

  const [created] = await db
    .insert(rehearsal)
    .values({
      organizationId: user.organizationId,
      suborganizationId: user.isSuborganization
        ? user.activeOrganizationId
        : null,
      name: data.name,
      kind: data.kind,
      weekday: data.kind === "fixed" ? (data.weekday ?? null) : null,
      date: data.kind === "extraordinary" ? (data.date ?? null) : null,
      startTime: data.startTime,
      description: data.description || null,
      replacesRehearsalId:
        data.kind === "extraordinary"
          ? (data.replacesRehearsalId ?? null)
          : null,
      createdBy: user.id,
    })
    .returning({ id: rehearsal.id });
  if (data.kind === "extraordinary" && participants.ids.length > 0) {
    await db.insert(rehearsalParticipant).values(
      participants.ids.map((userId) => ({
        rehearsalId: created.id,
        userId,
      })),
    );
  }
  await notifyRehearsal({
    rehearsalId: created.id,
    type:
      data.kind === "extraordinary" && data.replacesRehearsalId
        ? "rehearsal_replaced"
        : "rehearsal_updated",
  });
  await recordAudit({
    actorUserId: user.id,
    organizationId: user.organizationId,
    action: "rehearsal.create",
    entityType: "rehearsal",
    entityId: created.id,
    metadata: { kind: data.kind, name: data.name },
  });
  revalidatePath("/ensaios");
  return { ok: true, success: "Ensaio criado." };
}

export async function cancelRehearsalAction(input: {
  rehearsalId: string;
}): Promise<RehearsalActionState> {
  const user = await requireWorshipModule("rehearsals");
  const parsed = z.object({ rehearsalId: z.uuid() }).safeParse(input);
  if (!parsed.success) return { error: "Ensaio inválido." };
  const db = getDb();
  const [existing] = await db
    .select({ id: rehearsal.id, kind: rehearsal.kind, name: rehearsal.name })
    .from(rehearsal)
    .where(
      and(
        eq(rehearsal.id, parsed.data.rehearsalId),
        eq(rehearsal.organizationId, user.organizationId),
        scopeCondition(user),
        isNull(rehearsal.cancelledAt),
      ),
    )
    .limit(1);
  if (!existing) return { error: "Ensaio não encontrado." };
  if (!canManageKind(user.role, existing.kind)) {
    return { error: "Sem permissão para cancelar este ensaio." };
  }
  await db
    .update(rehearsal)
    .set({ cancelledAt: new Date(), updatedAt: new Date() })
    .where(eq(rehearsal.id, existing.id));
  await notifyRehearsal({
    rehearsalId: existing.id,
    type: "rehearsal_cancelled",
  });
  await recordAudit({
    actorUserId: user.id,
    organizationId: user.organizationId,
    action: "rehearsal.cancel",
    entityType: "rehearsal",
    entityId: existing.id,
    metadata: { kind: existing.kind, name: existing.name },
  });
  revalidatePath("/ensaios");
  return { ok: true, success: "Ensaio cancelado." };
}
