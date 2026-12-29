export type WorkerNotificationType =
  | "event_published"
  | "reminder_24h"
  | "reminder_day"
  | "event_updated"
  | "event_cancelled"
  | "member_unavailable"
  | "member_available"
  | "rehearsal_created"
  | "rehearsal_replaced"
  | "rehearsal_updated"
  | "rehearsal_cancelled"
  | "rehearsal_reminder_24h"
  | "setlist_review_requested"
  | "setlist_review_approved"
  | "setlist_review_rejected"
  | "song_suggestion_created"
  | "song_suggestion_added"
  | "song_suggestion_removed"
  | "member_approval_requested"
  | "member_substituted"
  | "event_meeting_summary";

const WEEKDAYS = [
  "Domingo",
  "Segunda-feira",
  "Terça-feira",
  "Quarta-feira",
  "Quinta-feira",
  "Sexta-feira",
  "Sábado",
];

export function buildRehearsalNotificationPayload(
  type:
    | "rehearsal_created"
    | "rehearsal_replaced"
    | "rehearsal_updated"
    | "rehearsal_cancelled"
    | "rehearsal_reminder_24h",
  rehearsal: {
    id: string;
    name: string;
    kind: string;
    date: string | null;
    weekday: number | null;
    startTime: string;
    replacesName: string | null;
  },
) {
  const date = rehearsal.date ? formatEventDate(rehearsal.date) : null;
  const when = date
    ? `${date} às ${rehearsal.startTime}`
    : `${WEEKDAYS[rehearsal.weekday ?? 0] ?? ""} às ${rehearsal.startTime}`;
  if (type === "rehearsal_reminder_24h") {
    return {
      title: "Lembrete de ensaio",
      body: `Amanhã há ensaio: ${rehearsal.name}, ${when}.`,
      data: { url: "/ensaios" },
    };
  }
  if (type === "rehearsal_created") {
    return {
      title: "Novo ensaio",
      body: `${rehearsal.name}, ${when}.`,
      data: { url: "/ensaios" },
    };
  }
  if (type === "rehearsal_replaced") {
    return {
      title: "Ensaio substituído",
      body: rehearsal.replacesName
        ? `O ensaio fixo ${rehearsal.replacesName} foi substituído por ${rehearsal.name}, em ${when}.`
        : `${rehearsal.name} foi marcado como extraordinário, em ${when}.`,
      data: { url: "/ensaios" },
    };
  }
  if (type === "rehearsal_updated") {
    return {
      title: "Ensaio alterado",
      body: `${rehearsal.name}, ${when}, foi alterado.`,
      data: { url: "/ensaios" },
    };
  }
  return {
    title: "Ensaio cancelado",
    body: `${rehearsal.name}, ${when}, foi cancelado.`,
    data: { url: "/ensaios" },
  };
}

export function buildSetlistNotificationPayload(
  type:
    | "setlist_review_requested"
    | "setlist_review_approved"
    | "setlist_review_rejected",
  event: { id: string; name: string },
  requestedByName?: string | null,
) {
  const data = { url: `/eventos/${event.id}` };
  if (type === "setlist_review_requested") {
    return {
      title: "Alterações ao setlist pendentes",
      body: `${requestedByName?.trim() || "Um ministro"} propôs alterações ao setlist de ${event.name}.`,
      data,
    };
  }
  if (type === "setlist_review_approved") {
    return {
      title: "Alterações ao setlist aceites",
      body: `As alterações ao setlist de ${event.name} foram aceites.`,
      data,
    };
  }
  return {
    title: "Alterações ao setlist rejeitadas",
    body: `As alterações ao setlist de ${event.name} foram rejeitadas e o setlist anterior foi reposto.`,
    data,
  };
}

export function buildOrganizationNotificationPayload(
  type:
    | "song_suggestion_created"
    | "song_suggestion_added"
    | "song_suggestion_removed"
    | "member_approval_requested",
  organizationName: string,
) {
  if (type === "song_suggestion_created") {
    return {
      title: "Nova sugestão de louvor",
      body: `Foi enviada uma nova sugestão de louvor em ${organizationName}.`,
      data: { url: "/" },
    };
  }
  if (type === "song_suggestion_added") {
    return {
      title: "Sugestão adicionada ao repertório",
      body: `A tua sugestão de louvor foi adicionada ao repertório de ${organizationName}.`,
      data: { url: "/repertorio" },
    };
  }
  if (type === "song_suggestion_removed") {
    return {
      title: "Sugestão removida",
      body: `A tua sugestão de louvor foi removida de ${organizationName}.`,
      data: { url: "/" },
    };
  }
  return {
    title: "Novo pedido de adesão",
    body: `Há um novo pedido de adesão pendente em ${organizationName}.`,
    data: { url: "/admin/convites" },
  };
}

export function buildSubstitutionNotificationPayload(event: {
  id: string;
  name: string;
}) {
  return {
    title: "Foste substituído",
    body: `Foste substituído na equipa do evento ${event.name}.`,
    data: { url: `/eventos/${event.id}` },
  };
}

export function formatEventDate(value: string): string {
  const [year, month, day] = value.split("-");
  if (!year || !month || !day) return value;
  return `${day}/${month}/${year}`;
}

export function buildNotificationPayload(
  type: WorkerNotificationType,
  event: { id: string; name: string; eventDate: string },
  member?: { name: string; startDate: string; endDate: string },
) {
  const date = formatEventDate(event.eventDate);
  if (type === "event_published") {
    return {
      title: "Nova escala publicada",
      body: `Foi publicada uma nova escala. Está escalado para o evento ${event.name}, no dia ${date}. Consulte as suas atribuições.`,
      data: { url: `/eventos/${event.id}` },
    };
  }
  if (type === "reminder_24h") {
    return {
      title: "Lembrete de escala",
      body: `Amanhã tem evento: ${event.name}. Consulte a sua escala e confirme as suas atribuições.`,
      data: { url: `/eventos/${event.id}` },
    };
  }
  if (type === "reminder_day") {
    return {
      title: "Hoje tem escala",
      body: `Hoje participa no evento ${event.name}. Consulte o horário, as músicas e as suas atribuições.`,
      data: { url: `/eventos/${event.id}` },
    };
  }
  if (type === "event_updated") {
    return {
      title: "Escala atualizada",
      body: `A escala do evento ${event.name}, no dia ${date}, foi atualizada. Consulte as novas informações.`,
      data: { url: `/eventos/${event.id}` },
    };
  }
  if (type === "event_cancelled") {
    return {
      title: "Escala cancelada",
      body: `O evento ${event.name}, no dia ${date}, foi cancelado.`,
      data: { url: `/eventos/${event.id}` },
    };
  }
  if (type === "event_meeting_summary") {
    return {
      title: "Sumário de reunião disponível",
      body: `Foi escrito o sumário de ${event.name}, no dia ${date}.`,
      data: { url: `/eventos/${event.id}` },
    };
  }
  if (type === "member_unavailable") {
    const detail = member
      ? `${member.name} indicou indisponibilidade para o evento ${event.name}, no dia ${date}.`
      : `Foi registada uma nova indisponibilidade para o evento ${event.name}, no dia ${date}.`;
    return {
      title: "Membro indisponível",
      body: detail,
      data: { url: `/eventos/${event.id}` },
    };
  }
  const detail = member
    ? `A indisponibilidade de ${member.name} para o evento ${event.name}, no dia ${date}, foi resolvida.`
    : `A disponibilidade de um membro para o evento ${event.name}, no dia ${date}, foi atualizada.`;
  return {
    title: "Membro disponível novamente",
    body: detail,
    data: { url: `/eventos/${event.id}` },
  };
}

export function computeBackoffSeconds(attempts: number): number {
  return Math.min(3600, 60 * 2 ** Math.max(0, attempts));
}

export function isSubscriptionGone(statusCode: number | undefined): boolean {
  return statusCode === 404 || statusCode === 410;
}
