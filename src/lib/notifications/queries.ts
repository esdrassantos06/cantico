import { and, count, desc, eq, isNull, ne, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getDb } from "@/lib/db";
import {
  event,
  notificationJob,
  organization,
  pushSubscription,
  rehearsal,
  user,
} from "@/lib/db/schema";
import type { NotificationType } from "./policy";

export type PushSubscriptionDto = {
  id: string;
  deviceLabel: string | null;
  userAgent: string | null;
  createdAt: Date;
  lastUsedAt: Date | null;
};

export type NotificationInboxItem = {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  href: string;
  createdAt: string;
  readAt: string | null;
};

export type NotificationInboxRow = {
  id: string;
  type: NotificationType;
  scheduledAt: Date;
  readAt: Date | null;
  eventId: string | null;
  eventName: string | null;
  eventDate: string | null;
  rehearsalId: string | null;
  rehearsalName: string | null;
  replacesName: string | null;
  rehearsalDate: string | null;
  rehearsalWeekday: number | null;
  rehearsalStartTime: string | null;
  organizationName: string | null;
  subjectName: string | null;
};

const WEEKDAYS = [
  "Domingo",
  "Segunda-feira",
  "Terça-feira",
  "Quarta-feira",
  "Quinta-feira",
  "Sexta-feira",
  "Sábado",
];

function formatDate(value: string | null): string {
  if (!value) return "";
  const [year, month, day] = value.split("-");
  return year && month && day ? `${day}/${month}/${year}` : value;
}

export function buildNotificationInboxItem(
  row: NotificationInboxRow,
): NotificationInboxItem {
  const eventName = row.eventName ?? "o evento";
  const eventDate = row.eventDate ? `, em ${formatDate(row.eventDate)}` : "";
  const eventHref = row.eventId ? `/eventos/${row.eventId}` : "/eventos";
  const whoseRehearsal = row.rehearsalName ?? "o ensaio";
  const whenParts = [
    row.rehearsalDate
      ? formatDate(row.rehearsalDate)
      : row.rehearsalWeekday !== null
        ? (WEEKDAYS[row.rehearsalWeekday] ?? "")
        : "",
    row.rehearsalStartTime ? `às ${row.rehearsalStartTime}` : "",
  ].filter(Boolean);
  const when = whenParts.length > 0 ? whenParts.join(" ") : "sem data definida";
  let title = "Notificação";
  let body = "";
  let href = "/notificacoes";
  switch (row.type) {
    case "event_published":
      title = "Nova escala publicada";
      body = `Foste escalado para o evento ${eventName}${eventDate}.`;
      href = eventHref;
      break;
    case "reminder_24h":
      title = "Lembrete de escala";
      body = `Amanhã tem evento: ${eventName}.`;
      href = eventHref;
      break;
    case "reminder_day":
      title = "Hoje tem escala";
      body = `Hoje participa no evento ${eventName}.`;
      href = eventHref;
      break;
    case "event_updated":
      title = "Escala atualizada";
      body = `A escala do evento ${eventName}${eventDate} foi atualizada.`;
      href = eventHref;
      break;
    case "event_cancelled":
      title = "Escala cancelada";
      body = `O evento ${eventName}${eventDate} foi cancelado.`;
      href = eventHref;
      break;
    case "member_unavailable":
      title = "Membro indisponível";
      body = `${row.subjectName ?? "Um membro"} indicou indisponibilidade para o evento ${eventName}${eventDate}.`;
      href = eventHref;
      break;
    case "member_available":
      title = "Membro disponível novamente";
      body = `A indisponibilidade de ${row.subjectName ?? "um membro"} para o evento ${eventName}${eventDate} foi resolvida.`;
      href = eventHref;
      break;
    case "member_substituted":
      title = "Foste substituído";
      body = `Foste substituído na equipa do evento ${eventName}.`;
      href = eventHref;
      break;
    case "event_meeting_summary":
      title = "Sumário de reunião disponível";
      body = `Foi escrito o sumário de ${eventName}${eventDate}.`;
      href = eventHref;
      break;
    case "rehearsal_reminder_24h":
      title = "Lembrete de ensaio";
      body = `Amanhã há ensaio: ${whoseRehearsal}, ${when}.`;
      href = "/ensaios";
      break;
    case "rehearsal_created":
      title = "Novo ensaio";
      body = `${whoseRehearsal}, ${when}.`;
      href = "/ensaios";
      break;
    case "rehearsal_replaced":
      title = "Ensaio substituído";
      body = row.replacesName
        ? `O ensaio fixo ${row.replacesName} foi substituído por ${whoseRehearsal}, em ${when}.`
        : `${whoseRehearsal} foi marcado como extraordinário, em ${when}.`;
      href = "/ensaios";
      break;
    case "rehearsal_updated":
      title = "Ensaio alterado";
      body = `${whoseRehearsal}, ${when}, foi alterado.`;
      href = "/ensaios";
      break;
    case "rehearsal_cancelled":
      title = "Ensaio cancelado";
      body = `${whoseRehearsal}, ${when}, foi cancelado.`;
      href = "/ensaios";
      break;
    case "setlist_review_requested":
      title = "Alterações ao setlist pendentes";
      body = `${row.subjectName ?? "Um ministro"} propôs alterações ao setlist de ${eventName}.`;
      href = eventHref;
      break;
    case "setlist_review_approved":
      title = "Alterações ao setlist aceites";
      body = `As alterações ao setlist de ${eventName} foram aceites.`;
      href = eventHref;
      break;
    case "setlist_review_rejected":
      title = "Alterações ao setlist rejeitadas";
      body = `As alterações ao setlist de ${eventName} foram rejeitadas e o setlist anterior foi reposto.`;
      href = eventHref;
      break;
    case "song_suggestion_created":
      title = "Nova sugestão de louvor";
      body = `Foi enviada uma nova sugestão de louvor em ${row.organizationName ?? "a organização"}.`;
      href = "/";
      break;
    case "song_suggestion_added":
      title = "Sugestão adicionada ao repertório";
      body = `A tua sugestão de louvor foi adicionada ao repertório de ${row.organizationName ?? "a organização"}.`;
      href = "/repertorio";
      break;
    case "song_suggestion_removed":
      title = "Sugestão removida";
      body = `A tua sugestão de louvor foi removida de ${row.organizationName ?? "a organização"}.`;
      href = "/";
      break;
    case "member_approval_requested":
      title = "Novo pedido de adesão";
      body = `Há um novo pedido de adesão pendente em ${row.organizationName ?? "a organização"}.`;
      href = "/admin/convites";
      break;
  }
  return {
    id: row.id,
    type: row.type,
    title,
    body,
    href,
    createdAt: row.scheduledAt.toISOString(),
    readAt: row.readAt ? row.readAt.toISOString() : null,
  };
}

export async function getUserPushSubscriptions(
  userId: string,
): Promise<PushSubscriptionDto[]> {
  return getDb()
    .select({
      id: pushSubscription.id,
      deviceLabel: pushSubscription.deviceLabel,
      userAgent: pushSubscription.userAgent,
      createdAt: pushSubscription.createdAt,
      lastUsedAt: pushSubscription.lastUsedAt,
    })
    .from(pushSubscription)
    .where(
      and(
        eq(pushSubscription.userId, userId),
        isNull(pushSubscription.revokedAt),
      ),
    )
    .orderBy(desc(pushSubscription.createdAt));
}

export async function getUserNotifications(
  userId: string,
  limit = 50,
): Promise<NotificationInboxItem[]> {
  const subject = alias(user, "notification_subject");
  const replacedRehearsal = alias(rehearsal, "notification_replaced_rehearsal");
  const rows = await getDb()
    .select({
      id: notificationJob.id,
      type: notificationJob.notificationType,
      scheduledAt: notificationJob.scheduledAt,
      readAt: notificationJob.readAt,
      eventId: notificationJob.eventId,
      eventName: event.name,
      eventDate: event.eventDate,
      rehearsalId: notificationJob.rehearsalId,
      rehearsalName: rehearsal.name,
      replacesName: replacedRehearsal.name,
      rehearsalDate: rehearsal.date,
      rehearsalWeekday: rehearsal.weekday,
      rehearsalStartTime: rehearsal.startTime,
      organizationName: organization.name,
      subjectName: subject.name,
    })
    .from(notificationJob)
    .leftJoin(event, eq(event.id, notificationJob.eventId))
    .leftJoin(rehearsal, eq(rehearsal.id, notificationJob.rehearsalId))
    .leftJoin(
      replacedRehearsal,
      eq(replacedRehearsal.id, rehearsal.replacesRehearsalId),
    )
    .leftJoin(organization, eq(organization.id, notificationJob.organizationId))
    .leftJoin(subject, eq(subject.id, notificationJob.subjectUserId))
    .where(
      and(
        eq(notificationJob.userId, userId),
        sql`${notificationJob.scheduledAt} <= now()`,
        ne(notificationJob.status, "cancelled"),
      ),
    )
    .orderBy(desc(notificationJob.scheduledAt))
    .limit(limit);
  return rows.map((row) =>
    buildNotificationInboxItem({
      ...row,
      type: row.type as NotificationType,
    }),
  );
}

export async function getUnreadNotificationCount(
  userId: string,
): Promise<number> {
  const [row] = await getDb()
    .select({ value: count() })
    .from(notificationJob)
    .where(
      and(
        eq(notificationJob.userId, userId),
        isNull(notificationJob.readAt),
        sql`${notificationJob.scheduledAt} <= now()`,
        ne(notificationJob.status, "cancelled"),
      ),
    );
  return row?.value ?? 0;
}
