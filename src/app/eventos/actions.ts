"use server";

import { randomUUID } from "node:crypto";
import { and, asc, eq, isNotNull, isNull, sql, type SQL } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireLeader, requireUser } from "@/lib/auth/session";
import {
  invalidateExternalSongsCache,
  revalidateEventViews,
} from "@/lib/cache";
import { getDb } from "@/lib/db";
import {
  event,
  eventMinister,
  eventSetlistReview,
  eventSong,
  memberUnavailability,
  organizationMember,
  song,
  songVersion,
  user,
} from "@/lib/db/schema";
import { canManageEventSetlist } from "@/lib/events/access";
import {
  clearEventSetlistReview,
  isSetlistApprover,
  queueEventSetlistReview,
  restoreEventSetlistSnapshot,
  setlistMutationMessage,
} from "@/lib/events/setlist-approval";
import {
  addEventSongSchema,
  addNewExternalEventSongSchema,
  createEventSchema,
  deleteEventSongSchema,
  eventMinisterSchema,
  formatMeetingTypes,
  isDuplicateSetlistSong,
  moveEventSongSchema,
  reorderEventSongsSchema,
  sanitizeMeetingSummary,
  slotForCategory,
  updateEventSchema,
  updateEventSongKeySchema,
  updateEventStatusSchema,
  validateSetlist,
  type SetlistCategory,
} from "@/lib/events/policy";
import {
  getEventDetail,
  getSongWithVersionForEvent,
} from "@/lib/events/queries";
import {
  notifyMeetingSummaryWritten,
  notifyMemberSubstituted,
  notifySetlistReviewDecision,
  notifySetlistReviewRequested,
  queueMemberAvailabilityNotification,
  syncEventNotifications,
} from "@/lib/notifications/service";
import { recordAudit } from "@/lib/security/audit";
import { parseBpm } from "@/lib/repertoire/policy";

export type EventFormState = {
  error?: string;
  success?: string;
  warning?: string;
  eventId?: string;
};

type DbClient = ReturnType<typeof getDb>;
type Transaction = Parameters<Parameters<DbClient["transaction"]>[0]>[0];

function todayInTimeZone(): string {
  const timeZone = process.env.APP_TIMEZONE?.trim() || "Europe/Lisbon";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function textField(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function eventScopeCondition(user: {
  isSuborganization: boolean;
  activeOrganizationId: string;
}): SQL | undefined {
  return user.isSuborganization
    ? eq(event.suborganizationId, user.activeOrganizationId)
    : undefined;
}

async function lockEvent(
  tx: Transaction,
  eventId: string,
  organizationId: string,
  suborganizationId: string | null,
) {
  const [row] = await tx
    .select({ id: event.id })
    .from(event)
    .where(
      and(
        eq(event.id, eventId),
        eq(event.organizationId, organizationId),
        suborganizationId
          ? eq(event.suborganizationId, suborganizationId)
          : undefined,
      ),
    )
    .limit(1)
    .for("update");
  return row ?? null;
}

async function getSetlistRows(tx: Transaction, eventId: string) {
  return tx
    .select({
      id: eventSong.id,
      category: eventSong.category,
      songBank: eventSong.songBank,
      songId: eventSong.songId,
      title: eventSong.title,
      mainArtist: eventSong.mainArtist,
      versionUrl: eventSong.versionUrl,
    })
    .from(eventSong)
    .where(eq(eventSong.eventId, eventId));
}

function toPolicyItems(rows: Awaited<ReturnType<typeof getSetlistRows>>) {
  return rows.map((row) => ({
    category: row.category as SetlistCategory,
    isExternal: row.songBank === "external",
  }));
}

async function writeNumberedOrder(
  tx: Transaction,
  rows: { id: string }[],
): Promise<void> {
  for (const row of rows) {
    await tx
      .update(eventSong)
      .set({ slot: `tmp:${row.id}`, position: null })
      .where(eq(eventSong.id, row.id));
  }
  for (let index = 0; index < rows.length; index += 1) {
    await tx
      .update(eventSong)
      .set({
        slot: slotForCategory("numbered", index + 1),
        position: index + 1,
      })
      .where(eq(eventSong.id, rows[index].id));
  }
}

export async function createEventAction(
  input: unknown,
): Promise<EventFormState> {
  const admin = await requireLeader();
  const parsed = createEventSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const db = getDb();
  const meetingSummary =
    parsed.data.eventType === "meeting"
      ? sanitizeMeetingSummary(parsed.data.meetingSummary)
      : [];
  const sourceId = parsed.data.duplicateFromId || null;
  const source = sourceId
    ? await getEventDetail(
        sourceId,
        admin.organizationId,
        admin.isSuborganization ? admin.activeOrganizationId : null,
      )
    : null;
  if (sourceId && !source) return { error: "Evento original não encontrado." };

  let newEventId = "";
  await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(event)
      .values({
        organizationId: admin.organizationId,
        suborganizationId: admin.isSuborganization
          ? admin.activeOrganizationId
          : null,
        name: parsed.data.name.trim(),
        eventDate: parsed.data.eventDate,
        startTime: parsed.data.startTime || null,
        responsibleId: parsed.data.responsibleId || null,
        status: "draft",
        eventType: parsed.data.eventType ?? "service",
        meetingType: formatMeetingTypes(
          parsed.data.eventType === "meeting"
            ? (parsed.data.meetingTypes ?? [])
            : [],
        ),
        meetingSummary: meetingSummary.length > 0 ? meetingSummary : null,
        createdBy: admin.id,
      })
      .returning({ id: event.id });
    newEventId = created.id;

    if (source) {
      if (source.ministers.length > 0) {
        await tx.insert(eventMinister).values(
          source.ministers.map((minister) => ({
            eventId: created.id,
            userId: minister.userId,
            assignment: minister.assignment,
            isMinister: minister.isMinister,
          })),
        );
      }
      if (source.songs.length > 0) {
        await tx.insert(eventSong).values(
          source.songs.map((item) => ({
            eventId: created.id,
            slot: item.slot,
            category: item.category,
            position: item.position,
            songId: item.songId,
            versionId: item.versionId,
            songBank: item.songBank,
            title: item.title,
            mainArtist: item.mainArtist,
            versionLabel: item.versionLabel,
            versionPerformer: item.versionPerformer,
            versionUrl: item.versionUrl,
            musicalKey: item.musicalKey,
            bpm: item.bpm,
          })),
        );
      }
    }
  });

  if (meetingSummary.length > 0) {
    await notifyMeetingSummaryWritten({
      eventId: newEventId,
      blocks: meetingSummary,
    });
  }
  await recordAudit({
    actorUserId: admin.id,
    action: "event.create",
    entityType: "event",
    entityId: newEventId,
    metadata: {
      name: parsed.data.name.trim(),
      eventDate: parsed.data.eventDate,
      duplicatedFromId: sourceId,
    },
  });
  revalidateEventViews(newEventId);
  return { success: "Evento criado.", eventId: newEventId };
}

export async function updateEventAction(
  input: unknown,
): Promise<EventFormState> {
  const admin = await requireLeader();
  const parsed = updateEventSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const db = getDb();
  const [existing] = await db
    .select({
      id: event.id,
      status: event.status,
      meetingSummary: event.meetingSummary,
    })
    .from(event)
    .where(
      and(
        eq(event.id, parsed.data.id),
        eq(event.organizationId, admin.organizationId),
        eventScopeCondition(admin),
      ),
    )
    .limit(1);
  if (!existing) return { error: "Evento não encontrado." };
  if (existing.status === "cancelled") {
    return { error: "Um evento cancelado não pode ser editado." };
  }

  const meetingSummary =
    parsed.data.eventType === "meeting"
      ? sanitizeMeetingSummary(parsed.data.meetingSummary)
      : [];
  const previousSummary = sanitizeMeetingSummary(existing.meetingSummary);
  const summaryChanged =
    JSON.stringify(meetingSummary) !== JSON.stringify(previousSummary);

  await db
    .update(event)
    .set({
      name: parsed.data.name.trim(),
      eventDate: parsed.data.eventDate,
      startTime: parsed.data.startTime || null,
      responsibleId: parsed.data.responsibleId || null,
      eventType: parsed.data.eventType ?? "service",
      meetingType: formatMeetingTypes(
        parsed.data.eventType === "meeting"
          ? (parsed.data.meetingTypes ?? [])
          : [],
      ),
      meetingSummary: meetingSummary.length > 0 ? meetingSummary : null,
    })
    .where(
      and(
        eq(event.id, parsed.data.id),
        eq(event.organizationId, admin.organizationId),
        eventScopeCondition(admin),
      ),
    );

  await syncEventNotifications(parsed.data.id, { notifyUpdate: true });
  if (summaryChanged && meetingSummary.length > 0) {
    await notifyMeetingSummaryWritten({
      eventId: parsed.data.id,
      blocks: meetingSummary,
    });
  }
  await recordAudit({
    actorUserId: admin.id,
    action: "event.update",
    entityType: "event",
    entityId: parsed.data.id,
    metadata: {
      name: parsed.data.name.trim(),
      eventDate: parsed.data.eventDate,
      startTime: parsed.data.startTime || null,
    },
  });
  revalidateEventViews(parsed.data.id);
  return { success: "Evento atualizado.", eventId: parsed.data.id };
}

export async function setEventStatusAction(input: {
  eventId: string;
  status: "draft" | "finalized";
}): Promise<EventFormState> {
  const admin = await requireLeader();
  const parsed = updateEventStatusSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const [current] = await getDb()
    .select({ status: event.status })
    .from(event)
    .where(
      and(
        eq(event.id, parsed.data.eventId),
        eq(event.organizationId, admin.organizationId),
        eventScopeCondition(admin),
      ),
    )
    .limit(1);
  if (!current) return { error: "Evento não encontrado." };
  if (current.status === "cancelled") {
    return { error: "Um evento cancelado não pode mudar de estado." };
  }

  await getDb()
    .update(event)
    .set({ status: parsed.data.status })
    .where(eq(event.id, parsed.data.eventId));
  await syncEventNotifications(parsed.data.eventId);
  await recordAudit({
    actorUserId: admin.id,
    action:
      parsed.data.status === "finalized"
        ? "event.finalize"
        : "event.unfinalize",
    entityType: "event",
    entityId: parsed.data.eventId,
    metadata: { status: parsed.data.status },
  });
  revalidateEventViews(parsed.data.eventId);
  return {
    success:
      parsed.data.status === "finalized"
        ? "Escala finalizada."
        : "Evento guardado como rascunho.",
  };
}

export async function cancelEventAction(input: {
  eventId: string;
}): Promise<EventFormState> {
  const admin = await requireLeader();
  const parsed = z.object({ eventId: z.uuid() }).safeParse(input);
  if (!parsed.success) return { error: "Evento inválido." };

  const [cancelled] = await getDb()
    .update(event)
    .set({
      status: "cancelled",
      calendarSequence: sql`${event.calendarSequence} + 1`,
    })
    .where(
      and(
        eq(event.id, parsed.data.eventId),
        eq(event.organizationId, admin.organizationId),
        eventScopeCondition(admin),
        eq(event.status, "finalized"),
      ),
    )
    .returning({ id: event.id });
  if (!cancelled) {
    return { error: "Só é possível cancelar um evento finalizado." };
  }

  await syncEventNotifications(cancelled.id);
  await recordAudit({
    actorUserId: admin.id,
    action: "event.cancel",
    entityType: "event",
    entityId: cancelled.id,
    metadata: { status: "cancelled" },
  });
  revalidateEventViews(cancelled.id);
  return { success: "Evento cancelado." };
}

export async function deleteEventAction(
  formData: FormData,
): Promise<EventFormState> {
  const admin = await requireLeader();
  const eventId = textField(formData, "eventId");
  const parsed = z.uuid().safeParse(eventId);
  if (!parsed.success) return { error: "Evento inválido." };
  const [deleted] = await getDb()
    .delete(event)
    .where(
      and(
        eq(event.id, parsed.data),
        eq(event.organizationId, admin.organizationId),
        eventScopeCondition(admin),
      ),
    )
    .returning({ id: event.id, name: event.name });
  if (!deleted) return { error: "Evento não encontrado." };
  await recordAudit({
    actorUserId: admin.id,
    action: "event.delete",
    entityType: "event",
    entityId: deleted.id,
    metadata: { name: deleted.name },
  });
  revalidateEventViews(parsed.data);
  return { success: "Evento eliminado." };
}

export async function duplicateEventAction(
  formData: FormData,
): Promise<EventFormState> {
  const admin = await requireLeader();
  const eventId = textField(formData, "eventId");
  const parsed = z.uuid().safeParse(eventId);
  if (!parsed.success) return { error: "Evento inválido." };
  const [existing] = await getDb()
    .select({ id: event.id })
    .from(event)
    .where(
      and(
        eq(event.id, parsed.data),
        eq(event.organizationId, admin.organizationId),
        eventScopeCondition(admin),
      ),
    )
    .limit(1);
  if (!existing) return { error: "Evento não encontrado." };
  return {
    success: "Escolha a nova data para duplicar.",
    eventId: existing.id,
  };
}

export async function upsertEventMinisterAction(
  input: unknown,
): Promise<EventFormState> {
  const admin = await requireLeader();
  const parsed = eventMinisterSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const db = getDb();
  const isGuest = Boolean(parsed.data.isGuest);
  const targetUserId = isGuest ? null : (parsed.data.userId ?? null);
  if (!isGuest && !targetUserId) {
    return { error: "Selecione um membro." };
  }
  const [[existingEvent], [existingUser]] = await Promise.all([
    db
      .select({ id: event.id })
      .from(event)
      .where(
        and(
          eq(event.id, parsed.data.eventId),
          eq(event.organizationId, admin.organizationId),
          eventScopeCondition(admin),
        ),
      )
      .limit(1),
    targetUserId
      ? db
          .select({ id: user.id })
          .from(user)
          .innerJoin(organizationMember, eq(organizationMember.userId, user.id))
          .where(
            and(
              eq(user.id, targetUserId),
              eq(organizationMember.organizationId, admin.organizationId),
            ),
          )
          .limit(1)
      : Promise.resolve([{ id: "guest" }]),
  ]);
  if (!existingEvent) return { error: "Evento não encontrado." };
  if (!existingUser) return { error: "Membro não encontrado." };

  if (isGuest) {
    const [guest] = await db
      .select({ id: eventMinister.id })
      .from(eventMinister)
      .where(
        and(
          eq(eventMinister.eventId, parsed.data.eventId),
          eq(eventMinister.isGuest, true),
        ),
      )
      .limit(1);
    if (guest) {
      await db
        .update(eventMinister)
        .set({
          assignment: parsed.data.assignment.trim(),
          isMinister: parsed.data.isMinister,
          updatedAt: new Date(),
        })
        .where(eq(eventMinister.id, guest.id));
    } else {
      await db.insert(eventMinister).values({
        eventId: parsed.data.eventId,
        userId: null,
        isGuest: true,
        assignment: parsed.data.assignment.trim(),
        isMinister: parsed.data.isMinister,
      });
    }
  } else {
    await db
      .insert(eventMinister)
      .values({
        eventId: parsed.data.eventId,
        userId: targetUserId,
        isGuest: false,
        assignment: parsed.data.assignment.trim(),
        isMinister: parsed.data.isMinister,
      })
      .onConflictDoUpdate({
        target: [eventMinister.eventId, eventMinister.userId],
        set: {
          assignment: parsed.data.assignment.trim(),
          isMinister: parsed.data.isMinister,
          updatedAt: new Date(),
        },
      });
    if (targetUserId) {
      await db
        .delete(memberUnavailability)
        .where(
          and(
            eq(memberUnavailability.eventId, parsed.data.eventId),
            eq(memberUnavailability.userId, targetUserId),
            isNotNull(memberUnavailability.substitutedAt),
          ),
        );
    }
  }

  await syncEventNotifications(parsed.data.eventId, { notifyUpdate: true });
  await recordAudit({
    actorUserId: admin.id,
    action: "event_minister.upsert",
    entityType: "event",
    entityId: parsed.data.eventId,
    metadata: {
      userId: parsed.data.userId,
      isMinister: parsed.data.isMinister,
    },
  });
  revalidateEventViews(parsed.data.eventId);
  return { success: "Equipa atualizada." };
}

export async function substituteEventMinisterAction(
  formData: FormData,
): Promise<EventFormState> {
  const admin = await requireLeader();
  const parsed = z
    .object({
      eventId: z.uuid(),
      fromUserId: z.string().min(1),
      toUserId: z.string().min(1),
    })
    .safeParse({
      eventId: textField(formData, "eventId"),
      fromUserId: textField(formData, "fromUserId"),
      toUserId: textField(formData, "toUserId"),
    });
  if (!parsed.success) return { error: "Dados inválidos." };
  if (parsed.data.fromUserId === parsed.data.toUserId) {
    return { error: "Escolha um membro diferente para substituir." };
  }

  const db = getDb();
  const [eventInOrganization] = await db
    .select({ id: event.id })
    .from(event)
    .where(
      and(
        eq(event.id, parsed.data.eventId),
        eq(event.organizationId, admin.organizationId),
        eventScopeCondition(admin),
      ),
    )
    .limit(1);
  if (!eventInOrganization) return { error: "Evento não encontrado." };
  const [targetUser] = await db
    .select({ id: user.id })
    .from(user)
    .innerJoin(organizationMember, eq(organizationMember.userId, user.id))
    .where(
      and(
        eq(user.id, parsed.data.toUserId),
        eq(organizationMember.organizationId, admin.organizationId),
      ),
    )
    .limit(1);
  if (!targetUser) return { error: "Membro não encontrado." };
  const [existingTarget] = await db
    .select({ id: eventMinister.id })
    .from(eventMinister)
    .where(
      and(
        eq(eventMinister.eventId, parsed.data.eventId),
        eq(eventMinister.userId, parsed.data.toUserId),
      ),
    )
    .limit(1);
  if (existingTarget) {
    return { error: "O membro escolhido já está na equipa." };
  }
  const [targetUnavailable] = await db
    .select({ id: memberUnavailability.id })
    .from(memberUnavailability)
    .where(
      and(
        eq(memberUnavailability.eventId, parsed.data.eventId),
        eq(memberUnavailability.userId, parsed.data.toUserId),
        isNull(memberUnavailability.substitutedAt),
      ),
    )
    .limit(1);
  if (targetUnavailable) {
    return { error: "O membro escolhido está indisponível para este evento." };
  }

  const updated = await db
    .update(eventMinister)
    .set({ userId: parsed.data.toUserId, updatedAt: new Date() })
    .where(
      and(
        eq(eventMinister.eventId, parsed.data.eventId),
        eq(eventMinister.userId, parsed.data.fromUserId),
      ),
    )
    .returning({ id: eventMinister.id });
  if (updated.length === 0) {
    return { error: "O membro a substituir não está na equipa." };
  }
  const resolved = await db
    .update(memberUnavailability)
    .set({ substitutedAt: new Date(), updatedAt: new Date() })
    .where(
      and(
        eq(memberUnavailability.eventId, parsed.data.eventId),
        eq(memberUnavailability.userId, parsed.data.fromUserId),
        isNull(memberUnavailability.substitutedAt),
      ),
    )
    .returning({ id: memberUnavailability.id });
  if (resolved.length > 0) {
    await queueMemberAvailabilityNotification({
      eventId: parsed.data.eventId,
      subjectUserId: parsed.data.fromUserId,
      available: true,
    });
  }
  await notifyMemberSubstituted({
    eventId: parsed.data.eventId,
    userId: parsed.data.fromUserId,
  });
  await syncEventNotifications(parsed.data.eventId, { notifyUpdate: true });
  await recordAudit({
    actorUserId: admin.id,
    action: "event_minister.substitute",
    entityType: "event",
    entityId: parsed.data.eventId,
    metadata: {
      fromUserId: parsed.data.fromUserId,
      toUserId: parsed.data.toUserId,
    },
  });
  revalidateEventViews(parsed.data.eventId);
  return { success: "Membro substituído." };
}

export async function removeEventMinisterAction(
  formData: FormData,
): Promise<EventFormState> {
  const admin = await requireLeader();
  const eventId = textField(formData, "eventId");
  const userId = textField(formData, "userId");
  const ministerId = textField(formData, "ministerId");
  if (!eventId || (!userId && !ministerId))
    return { error: "Dados inválidos." };
  const [eventInOrganization] = await getDb()
    .select({ id: event.id })
    .from(event)
    .where(
      and(
        eq(event.id, eventId),
        eq(event.organizationId, admin.organizationId),
        eventScopeCondition(admin),
      ),
    )
    .limit(1);
  if (!eventInOrganization) return { error: "Evento não encontrado." };
  const db = getDb();
  const [removed] = await db
    .delete(eventMinister)
    .where(
      ministerId
        ? and(
            eq(eventMinister.eventId, eventId),
            eq(eventMinister.id, ministerId),
          )
        : and(
            eq(eventMinister.eventId, eventId),
            eq(eventMinister.userId, userId),
          ),
    )
    .returning({ id: eventMinister.id, userId: eventMinister.userId });
  if (!removed) return { error: "Membro não encontrado na equipa." };
  const removedUnavailability = removed.userId
    ? (
        await db
          .delete(memberUnavailability)
          .where(
            and(
              eq(memberUnavailability.eventId, eventId),
              eq(memberUnavailability.userId, removed.userId),
            ),
          )
          .returning({ substitutedAt: memberUnavailability.substitutedAt })
      )[0]
    : undefined;
  if (
    removed.userId &&
    removedUnavailability &&
    !removedUnavailability.substitutedAt
  ) {
    await queueMemberAvailabilityNotification({
      eventId,
      subjectUserId: removed.userId,
      available: true,
    });
  }
  await syncEventNotifications(eventId, { notifyUpdate: true });
  await recordAudit({
    actorUserId: admin.id,
    action: "event_minister.remove",
    entityType: "event",
    entityId: eventId,
    metadata: { userId },
  });
  revalidateEventViews(eventId);
  return { success: "Membro removido da equipa." };
}

export async function setEventAvailabilityAction(input: {
  eventId: string;
  available: boolean;
}): Promise<EventFormState> {
  const currentUser = await requireUser();
  const parsed = z
    .object({ eventId: z.uuid(), available: z.boolean() })
    .safeParse(input);
  if (!parsed.success) return { error: "Dados inválidos." };

  const db = getDb();
  const [foundEvent] = await db
    .select({
      id: event.id,
      status: event.status,
      eventDate: event.eventDate,
    })
    .from(event)
    .where(
      and(
        eq(event.id, parsed.data.eventId),
        eq(event.organizationId, currentUser.organizationId),
        eventScopeCondition(currentUser),
      ),
    )
    .limit(1);
  if (!foundEvent) return { error: "Evento não encontrado." };
  if (foundEvent.status !== "finalized") {
    return {
      error: "Só eventos publicados permitem indicar indisponibilidade.",
    };
  }
  if (foundEvent.eventDate < todayInTimeZone()) {
    return { error: "Este evento já passou." };
  }

  const [existing] = await db
    .select({
      id: memberUnavailability.id,
      substitutedAt: memberUnavailability.substitutedAt,
    })
    .from(memberUnavailability)
    .where(
      and(
        eq(memberUnavailability.eventId, parsed.data.eventId),
        eq(memberUnavailability.userId, currentUser.id),
      ),
    )
    .limit(1);

  if (parsed.data.available) {
    if (existing?.substitutedAt) {
      return {
        error:
          "Já foste substituído neste evento. Não é possível voltar a marcar disponibilidade.",
      };
    }
    if (!existing) {
      return { error: "Não estás marcado como indisponível." };
    }
    await db
      .delete(memberUnavailability)
      .where(eq(memberUnavailability.id, existing.id));
    await queueMemberAvailabilityNotification({
      eventId: parsed.data.eventId,
      subjectUserId: currentUser.id,
      available: true,
    });
  } else {
    if (existing?.substitutedAt) {
      return {
        error:
          "Já foste substituído neste evento e não podes marcar indisponibilidade.",
      };
    }
    const [assigned] = await db
      .select({ id: eventMinister.id })
      .from(eventMinister)
      .where(
        and(
          eq(eventMinister.eventId, parsed.data.eventId),
          eq(eventMinister.userId, currentUser.id),
        ),
      )
      .limit(1);
    if (!assigned) {
      return { error: "Só membros escalados podem indicar indisponibilidade." };
    }
    if (!existing) {
      await db
        .insert(memberUnavailability)
        .values({
          eventId: parsed.data.eventId,
          userId: currentUser.id,
        })
        .onConflictDoNothing();
      await queueMemberAvailabilityNotification({
        eventId: parsed.data.eventId,
        subjectUserId: currentUser.id,
        available: false,
      });
    }
  }

  await recordAudit({
    actorUserId: currentUser.id,
    organizationId: currentUser.organizationId,
    action: parsed.data.available
      ? "event_availability.available"
      : "event_availability.unavailable",
    entityType: "event",
    entityId: parsed.data.eventId,
    metadata: { userId: currentUser.id },
  });
  revalidateEventViews(parsed.data.eventId);
  return {
    success: parsed.data.available
      ? "Voltaste a estar disponível."
      : "Indisponibilidade registada.",
  };
}

export async function addEventSongAction(
  input: unknown,
): Promise<EventFormState> {
  const currentUser = await requireUser();
  const parsed = addEventSongSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }
  if (!(await canManageEventSetlist(parsed.data.eventId, currentUser))) {
    return { error: "Sem permissão para editar o setlist deste evento." };
  }

  const chosen = await getSongWithVersionForEvent(
    parsed.data.songId,
    parsed.data.versionId,
    currentUser.organizationId,
  );
  if (!chosen) return { error: "Música ou versão não encontrada." };

  const needsApproval = !isSetlistApprover(currentUser.role);
  const db = getDb();
  const outcome = await db.transaction(async (tx) => {
    if (
      !(await lockEvent(
        tx,
        parsed.data.eventId,
        currentUser.organizationId,
        currentUser.isSuborganization ? currentUser.activeOrganizationId : null,
      ))
    ) {
      return { error: "Evento não encontrado." } as const;
    }

    const existingRows = await getSetlistRows(tx, parsed.data.eventId);
    if (
      isDuplicateSetlistSong(existingRows, {
        songId: chosen.songId,
        title: chosen.title,
        mainArtist: chosen.mainArtist,
        versionUrl: chosen.versionUrl,
      })
    ) {
      return { error: "Esta música já está no setlist." } as const;
    }
    const existing = toPolicyItems(existingRows);
    const candidate = {
      category: parsed.data.category,
      isExternal: chosen.bank === "external",
    };
    const validation = validateSetlist([...existing, candidate]);
    if (!validation.ok) return { error: validation.error } as const;

    if (needsApproval) {
      await queueEventSetlistReview(tx, {
        eventId: parsed.data.eventId,
        organizationId: currentUser.organizationId,
        requestedBy: currentUser.id,
      });
    } else {
      await clearEventSetlistReview(tx, parsed.data.eventId);
    }

    if (parsed.data.category === "numbered") {
      const numberedCount = existing.filter(
        (item) => item.category === "numbered",
      ).length;
      if (numberedCount >= 10) {
        return {
          error: "O setlist aceita no máximo 10 músicas numeradas.",
        } as const;
      }
      await tx.insert(eventSong).values({
        eventId: parsed.data.eventId,
        slot: `tmp:${randomUUID()}`,
        category: "numbered",
        position: null,
        songId: chosen.songId,
        versionId: chosen.versionId,
        songBank: chosen.bank,
        title: chosen.title,
        mainArtist: chosen.mainArtist,
        versionLabel: chosen.versionLabel,
        versionPerformer: chosen.versionPerformer,
        versionUrl: chosen.versionUrl,
        musicalKey: parsed.data.musicalKey || null,
        bpm: chosen.bpm,
      });
      const numbered = await tx
        .select({ id: eventSong.id })
        .from(eventSong)
        .where(
          and(
            eq(eventSong.eventId, parsed.data.eventId),
            eq(eventSong.category, "numbered"),
          ),
        )
        .orderBy(asc(eventSong.position), asc(eventSong.createdAt));
      await writeNumberedOrder(tx, numbered);
    } else {
      await tx.insert(eventSong).values({
        eventId: parsed.data.eventId,
        slot: parsed.data.category,
        category: parsed.data.category,
        position: null,
        songId: chosen.songId,
        versionId: chosen.versionId,
        songBank: chosen.bank,
        title: chosen.title,
        mainArtist: chosen.mainArtist,
        versionLabel: chosen.versionLabel,
        versionPerformer: chosen.versionPerformer,
        versionUrl: chosen.versionUrl,
        musicalKey: parsed.data.musicalKey || null,
        bpm: chosen.bpm,
      });
    }

    return { ok: true } as const;
  });

  if ("error" in outcome) return { error: outcome.error };
  await recordAudit({
    actorUserId: currentUser.id,
    action: "event_song.add",
    entityType: "event",
    entityId: parsed.data.eventId,
    metadata: {
      songId: parsed.data.songId,
      category: parsed.data.category,
      pendingApproval: needsApproval,
    },
  });
  if (!needsApproval) {
    await syncEventNotifications(parsed.data.eventId, { notifyUpdate: true });
  } else {
    await notifySetlistReviewRequested({
      eventId: parsed.data.eventId,
      requestedBy: currentUser.id,
    });
  }
  revalidateEventViews(parsed.data.eventId);
  return {
    success: setlistMutationMessage(
      needsApproval,
      "Música adicionada ao setlist.",
    ),
  };
}

export async function addNewExternalEventSongAction(
  input: unknown,
): Promise<EventFormState> {
  const currentUser = await requireUser();
  const parsed = addNewExternalEventSongSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }
  if (!(await canManageEventSetlist(parsed.data.eventId, currentUser))) {
    return { error: "Sem permissão para editar o setlist deste evento." };
  }

  const needsApproval = !isSetlistApprover(currentUser.role);
  const db = getDb();
  const externalBpm = parseBpm(parsed.data.bpm);
  let createdSongId = "";
  const outcome = await db.transaction(async (tx) => {
    if (
      !(await lockEvent(
        tx,
        parsed.data.eventId,
        currentUser.organizationId,
        currentUser.isSuborganization ? currentUser.activeOrganizationId : null,
      ))
    ) {
      return { error: "Evento não encontrado." } as const;
    }

    const existingRows = await getSetlistRows(tx, parsed.data.eventId);
    if (
      isDuplicateSetlistSong(existingRows, {
        title: parsed.data.title.trim(),
        mainArtist: parsed.data.mainArtist.trim(),
        versionUrl: parsed.data.versionUrl.trim(),
      })
    ) {
      return { error: "Esta música já está no setlist." } as const;
    }
    const existing = toPolicyItems(existingRows);
    const validation = validateSetlist([
      ...existing,
      { category: parsed.data.category, isExternal: true },
    ]);
    if (!validation.ok) return { error: validation.error } as const;

    if (needsApproval) {
      await queueEventSetlistReview(tx, {
        eventId: parsed.data.eventId,
        organizationId: currentUser.organizationId,
        requestedBy: currentUser.id,
      });
    } else {
      await clearEventSetlistReview(tx, parsed.data.eventId);
    }

    const [createdSong] = await tx
      .insert(song)
      .values({
        organizationId: currentUser.organizationId,
        bank: "external",
        title: parsed.data.title.trim(),
        mainArtist: parsed.data.mainArtist.trim(),
        originalKey: parsed.data.musicalKey,
        bpm: externalBpm,
        createdBy: currentUser.id,
      })
      .returning({ id: song.id });
    createdSongId = createdSong.id;

    const [createdVersion] = await tx
      .insert(songVersion)
      .values({
        songId: createdSong.id,
        label: "Original",
        url: parsed.data.versionUrl.trim(),
      })
      .returning({ id: songVersion.id });

    if (parsed.data.category === "numbered") {
      await tx.insert(eventSong).values({
        eventId: parsed.data.eventId,
        slot: `tmp:${randomUUID()}`,
        category: "numbered",
        position: null,
        songId: createdSong.id,
        versionId: createdVersion.id,
        songBank: "external",
        title: parsed.data.title.trim(),
        mainArtist: parsed.data.mainArtist.trim(),
        versionLabel: "Original",
        versionPerformer: null,
        versionUrl: parsed.data.versionUrl.trim(),
        musicalKey: parsed.data.musicalKey || null,
        bpm: externalBpm,
      });
      const numbered = await tx
        .select({ id: eventSong.id })
        .from(eventSong)
        .where(
          and(
            eq(eventSong.eventId, parsed.data.eventId),
            eq(eventSong.category, "numbered"),
          ),
        )
        .orderBy(asc(eventSong.position), asc(eventSong.createdAt));
      await writeNumberedOrder(tx, numbered);
    } else {
      await tx.insert(eventSong).values({
        eventId: parsed.data.eventId,
        slot: parsed.data.category,
        category: parsed.data.category,
        position: null,
        songId: createdSong.id,
        versionId: createdVersion.id,
        songBank: "external",
        title: parsed.data.title.trim(),
        mainArtist: parsed.data.mainArtist.trim(),
        versionLabel: "Original",
        versionPerformer: null,
        versionUrl: parsed.data.versionUrl.trim(),
        musicalKey: parsed.data.musicalKey || null,
        bpm: externalBpm,
      });
    }

    return { ok: true } as const;
  });

  if ("error" in outcome) return { error: outcome.error };
  await recordAudit({
    actorUserId: currentUser.id,
    action: "event_song.add_external",
    entityType: "event",
    entityId: parsed.data.eventId,
    metadata: {
      songId: createdSongId,
      category: parsed.data.category,
      pendingApproval: needsApproval,
    },
  });
  invalidateExternalSongsCache(createdSongId);
  if (!needsApproval) {
    await syncEventNotifications(parsed.data.eventId, { notifyUpdate: true });
  } else {
    await notifySetlistReviewRequested({
      eventId: parsed.data.eventId,
      requestedBy: currentUser.id,
    });
  }
  revalidatePath("/repertorio");
  revalidateEventViews(parsed.data.eventId);
  return {
    success: setlistMutationMessage(
      needsApproval,
      "Música externa criada e adicionada ao setlist.",
      "Música externa criada e alteração enviada para aprovação.",
    ),
  };
}

export async function deleteEventSongAction(input: {
  eventId: string;
  eventSongId: string;
}): Promise<EventFormState> {
  const currentUser = await requireUser();
  const parsed = deleteEventSongSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }
  if (!(await canManageEventSetlist(parsed.data.eventId, currentUser))) {
    return { error: "Sem permissão para editar o setlist deste evento." };
  }

  const needsApproval = !isSetlistApprover(currentUser.role);
  const db = getDb();
  const outcome = await db.transaction(async (tx) => {
    if (
      !(await lockEvent(
        tx,
        parsed.data.eventId,
        currentUser.organizationId,
        currentUser.isSuborganization ? currentUser.activeOrganizationId : null,
      ))
    ) {
      return { error: "Evento não encontrado." } as const;
    }
    const [item] = await tx
      .select({ id: eventSong.id, category: eventSong.category })
      .from(eventSong)
      .where(
        and(
          eq(eventSong.id, parsed.data.eventSongId),
          eq(eventSong.eventId, parsed.data.eventId),
        ),
      )
      .limit(1);
    if (!item) return { error: "Música do setlist não encontrada." } as const;

    if (needsApproval) {
      await queueEventSetlistReview(tx, {
        eventId: parsed.data.eventId,
        organizationId: currentUser.organizationId,
        requestedBy: currentUser.id,
      });
    } else {
      await clearEventSetlistReview(tx, parsed.data.eventId);
    }

    await tx.delete(eventSong).where(eq(eventSong.id, item.id));
    if (item.category === "numbered") {
      const numbered = await tx
        .select({ id: eventSong.id })
        .from(eventSong)
        .where(
          and(
            eq(eventSong.eventId, parsed.data.eventId),
            eq(eventSong.category, "numbered"),
          ),
        )
        .orderBy(asc(eventSong.position), asc(eventSong.createdAt));
      await writeNumberedOrder(tx, numbered);
    }
    return { ok: true } as const;
  });

  if ("error" in outcome) return { error: outcome.error };
  await recordAudit({
    actorUserId: currentUser.id,
    action: "event_song.remove",
    entityType: "event",
    entityId: parsed.data.eventId,
    metadata: {
      eventSongId: parsed.data.eventSongId,
      pendingApproval: needsApproval,
    },
  });
  if (!needsApproval) {
    await syncEventNotifications(parsed.data.eventId, { notifyUpdate: true });
  } else {
    await notifySetlistReviewRequested({
      eventId: parsed.data.eventId,
      requestedBy: currentUser.id,
    });
  }
  revalidateEventViews(parsed.data.eventId);
  return {
    success: setlistMutationMessage(
      needsApproval,
      "Música removida do setlist.",
      "Remoção enviada para aprovação de um líder ou administrador.",
    ),
  };
}

export async function moveEventSongAction(input: {
  eventId: string;
  eventSongId: string;
  direction: "up" | "down";
}): Promise<EventFormState> {
  const currentUser = await requireUser();
  const parsed = moveEventSongSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }
  if (!(await canManageEventSetlist(parsed.data.eventId, currentUser))) {
    return { error: "Sem permissão para editar o setlist deste evento." };
  }

  const needsApproval = !isSetlistApprover(currentUser.role);
  const db = getDb();
  const outcome = await db.transaction(async (tx) => {
    if (
      !(await lockEvent(
        tx,
        parsed.data.eventId,
        currentUser.organizationId,
        currentUser.isSuborganization ? currentUser.activeOrganizationId : null,
      ))
    ) {
      return { error: "Evento não encontrado." } as const;
    }
    const numbered = await tx
      .select({ id: eventSong.id })
      .from(eventSong)
      .where(
        and(
          eq(eventSong.eventId, parsed.data.eventId),
          eq(eventSong.category, "numbered"),
        ),
      )
      .orderBy(asc(eventSong.position), asc(eventSong.createdAt));
    const index = numbered.findIndex(
      (row) => row.id === parsed.data.eventSongId,
    );
    if (index === -1) return { error: "Música não encontrada." } as const;
    const target = parsed.data.direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= numbered.length) {
      return { ok: true } as const;
    }
    if (needsApproval) {
      await queueEventSetlistReview(tx, {
        eventId: parsed.data.eventId,
        organizationId: currentUser.organizationId,
        requestedBy: currentUser.id,
      });
    } else {
      await clearEventSetlistReview(tx, parsed.data.eventId);
    }
    const reordered = [...numbered];
    [reordered[index], reordered[target]] = [
      reordered[target],
      reordered[index],
    ];
    await writeNumberedOrder(tx, reordered);
    return { ok: true } as const;
  });

  if ("error" in outcome) return { error: outcome.error };
  await recordAudit({
    actorUserId: currentUser.id,
    action: "event_song.reorder",
    entityType: "event",
    entityId: parsed.data.eventId,
    metadata: {
      eventSongId: parsed.data.eventSongId,
      pendingApproval: needsApproval,
    },
  });
  if (!needsApproval) {
    await syncEventNotifications(parsed.data.eventId, { notifyUpdate: true });
  } else {
    await notifySetlistReviewRequested({
      eventId: parsed.data.eventId,
      requestedBy: currentUser.id,
    });
  }
  revalidateEventViews(parsed.data.eventId);
  return {
    success: setlistMutationMessage(needsApproval, "Ordem atualizada."),
  };
}

export async function reorderEventSongsAction(input: {
  eventId: string;
  orderedIds: string[];
}): Promise<EventFormState> {
  const currentUser = await requireUser();
  const parsed = reorderEventSongsSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }
  if (!(await canManageEventSetlist(parsed.data.eventId, currentUser))) {
    return { error: "Sem permissão para editar o setlist deste evento." };
  }

  const needsApproval = !isSetlistApprover(currentUser.role);
  const db = getDb();
  const outcome = await db.transaction(async (tx) => {
    if (
      !(await lockEvent(
        tx,
        parsed.data.eventId,
        currentUser.organizationId,
        currentUser.isSuborganization ? currentUser.activeOrganizationId : null,
      ))
    ) {
      return { error: "Evento não encontrado." } as const;
    }
    const numbered = await tx
      .select({ id: eventSong.id })
      .from(eventSong)
      .where(
        and(
          eq(eventSong.eventId, parsed.data.eventId),
          eq(eventSong.category, "numbered"),
        ),
      )
      .orderBy(asc(eventSong.position), asc(eventSong.createdAt));
    const existingIds = new Set(numbered.map((row) => row.id));
    if (
      numbered.length !== parsed.data.orderedIds.length ||
      parsed.data.orderedIds.some((id) => !existingIds.has(id)) ||
      new Set(parsed.data.orderedIds).size !== parsed.data.orderedIds.length
    ) {
      return { error: "Ordem do setlist inválida." } as const;
    }
    if (needsApproval) {
      await queueEventSetlistReview(tx, {
        eventId: parsed.data.eventId,
        organizationId: currentUser.organizationId,
        requestedBy: currentUser.id,
      });
    } else {
      await clearEventSetlistReview(tx, parsed.data.eventId);
    }
    await writeNumberedOrder(
      tx,
      parsed.data.orderedIds.map((id) => ({ id })),
    );
    return { ok: true } as const;
  });

  if ("error" in outcome) return { error: outcome.error };
  await recordAudit({
    actorUserId: currentUser.id,
    action: "event_song.reorder",
    entityType: "event",
    entityId: parsed.data.eventId,
    metadata: {
      count: parsed.data.orderedIds.length,
      pendingApproval: needsApproval,
    },
  });
  if (!needsApproval) {
    await syncEventNotifications(parsed.data.eventId, { notifyUpdate: true });
  } else {
    await notifySetlistReviewRequested({
      eventId: parsed.data.eventId,
      requestedBy: currentUser.id,
    });
  }
  revalidateEventViews(parsed.data.eventId);
  return {
    success: setlistMutationMessage(needsApproval, "Ordem atualizada."),
  };
}

export async function updateEventSongKeyAction(
  input: unknown,
): Promise<EventFormState> {
  const currentUser = await requireUser();
  const parsed = updateEventSongKeySchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const db = getDb();
  const needsApproval = !isSetlistApprover(currentUser.role);
  const outcome = await db.transaction(async (tx) => {
    const [item] = await tx
      .select({ eventId: eventSong.eventId })
      .from(eventSong)
      .where(eq(eventSong.id, parsed.data.eventSongId))
      .limit(1);
    if (!item) return { error: "Música do setlist não encontrada." } as const;
    if (!(await canManageEventSetlist(item.eventId, currentUser))) {
      return {
        error: "Sem permissão para editar o setlist deste evento.",
      } as const;
    }
    if (
      !(await lockEvent(
        tx,
        item.eventId,
        currentUser.organizationId,
        currentUser.isSuborganization ? currentUser.activeOrganizationId : null,
      ))
    ) {
      return { error: "Evento não encontrado." } as const;
    }
    if (needsApproval) {
      await queueEventSetlistReview(tx, {
        eventId: item.eventId,
        organizationId: currentUser.organizationId,
        requestedBy: currentUser.id,
      });
    } else {
      await clearEventSetlistReview(tx, item.eventId);
    }
    await tx
      .update(eventSong)
      .set({ musicalKey: parsed.data.musicalKey || null })
      .where(eq(eventSong.id, parsed.data.eventSongId));
    return { eventId: item.eventId } as const;
  });

  if ("error" in outcome) return { error: outcome.error };
  await recordAudit({
    actorUserId: currentUser.id,
    action: "event_song.update_key",
    entityType: "event",
    entityId: outcome.eventId,
    metadata: {
      eventSongId: parsed.data.eventSongId,
      pendingApproval: needsApproval,
    },
  });
  if (!needsApproval) {
    await syncEventNotifications(outcome.eventId, { notifyUpdate: true });
  } else {
    await notifySetlistReviewRequested({
      eventId: outcome.eventId,
      requestedBy: currentUser.id,
    });
  }
  revalidateEventViews(outcome.eventId);
  return {
    success: setlistMutationMessage(
      needsApproval,
      "Tom atualizado.",
      "Alteração de tom enviada para aprovação de um líder ou administrador.",
    ),
  };
}

export async function approveEventSetlistAction(input: {
  eventId: string;
}): Promise<EventFormState> {
  const approver = await requireLeader();
  const parsed = z.object({ eventId: z.uuid() }).safeParse(input);
  if (!parsed.success) return { error: "Evento inválido." };

  const db = getDb();
  const outcome = await db.transaction(async (tx) => {
    if (
      !(await lockEvent(
        tx,
        parsed.data.eventId,
        approver.organizationId,
        approver.isSuborganization ? approver.activeOrganizationId : null,
      ))
    ) {
      return { error: "Evento não encontrado." } as const;
    }
    const [review] = await tx
      .select({
        eventId: eventSetlistReview.eventId,
        requestedBy: eventSetlistReview.requestedBy,
      })
      .from(eventSetlistReview)
      .where(eq(eventSetlistReview.eventId, parsed.data.eventId))
      .limit(1);
    if (!review) {
      return { error: "Não há alterações pendentes no setlist." } as const;
    }
    await tx
      .delete(eventSetlistReview)
      .where(eq(eventSetlistReview.eventId, parsed.data.eventId));
    return { requestedBy: review.requestedBy } as const;
  });

  if ("error" in outcome) return { error: outcome.error };
  await recordAudit({
    actorUserId: approver.id,
    organizationId: approver.organizationId,
    action: "event_setlist.approve",
    entityType: "event",
    entityId: parsed.data.eventId,
    metadata: { requestedBy: outcome.requestedBy },
  });
  await syncEventNotifications(parsed.data.eventId, { notifyUpdate: true });
  if (outcome.requestedBy) {
    await notifySetlistReviewDecision({
      eventId: parsed.data.eventId,
      requestedBy: outcome.requestedBy,
      approved: true,
    });
  }
  revalidateEventViews(parsed.data.eventId);
  return { success: "Alterações ao setlist aceites." };
}

export async function rejectEventSetlistAction(input: {
  eventId: string;
}): Promise<EventFormState> {
  const approver = await requireLeader();
  const parsed = z.object({ eventId: z.uuid() }).safeParse(input);
  if (!parsed.success) return { error: "Evento inválido." };

  const db = getDb();
  const outcome = await db.transaction(async (tx) => {
    if (
      !(await lockEvent(
        tx,
        parsed.data.eventId,
        approver.organizationId,
        approver.isSuborganization ? approver.activeOrganizationId : null,
      ))
    ) {
      return { error: "Evento não encontrado." } as const;
    }
    const [review] = await tx
      .select({
        requestedBy: eventSetlistReview.requestedBy,
        snapshot: eventSetlistReview.snapshot,
      })
      .from(eventSetlistReview)
      .where(eq(eventSetlistReview.eventId, parsed.data.eventId))
      .limit(1);
    if (!review) {
      return { error: "Não há alterações pendentes no setlist." } as const;
    }
    await restoreEventSetlistSnapshot(tx, parsed.data.eventId, review.snapshot);
    await tx
      .delete(eventSetlistReview)
      .where(eq(eventSetlistReview.eventId, parsed.data.eventId));
    return { requestedBy: review.requestedBy } as const;
  });

  if ("error" in outcome) return { error: outcome.error };
  await recordAudit({
    actorUserId: approver.id,
    organizationId: approver.organizationId,
    action: "event_setlist.reject",
    entityType: "event",
    entityId: parsed.data.eventId,
    metadata: { requestedBy: outcome.requestedBy },
  });
  if (outcome.requestedBy) {
    await notifySetlistReviewDecision({
      eventId: parsed.data.eventId,
      requestedBy: outcome.requestedBy,
      approved: false,
    });
  }
  revalidateEventViews(parsed.data.eventId);
  return { success: "Alterações ao setlist rejeitadas." };
}
