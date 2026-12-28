export type WorkerNotificationType =
  | "event_published"
  | "reminder_24h"
  | "reminder_day"
  | "event_updated"
  | "event_cancelled"
  | "member_unavailable"
  | "member_available";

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
  if (type === "member_unavailable") {
    const detail = member
      ? `${member.name} indicou indisponibilidade entre ${formatEventDate(member.startDate)} e ${formatEventDate(member.endDate)}.`
      : "Foi registada uma nova indisponibilidade de um membro.";
    return {
      title: "Membro indisponível",
      body: `${detail} Evento afetado: ${event.name}, no dia ${date}.`,
      data: { url: `/eventos/${event.id}` },
    };
  }
  const detail = member
    ? `${member.name} voltou a estar disponível para o período indicado.`
    : "A disponibilidade de um membro foi atualizada.";
  return {
    title: "Membro disponível novamente",
    body: `${detail} Evento: ${event.name}, no dia ${date}.`,
    data: { url: `/eventos/${event.id}` },
  };
}

export function computeBackoffSeconds(attempts: number): number {
  return Math.min(3600, 60 * 2 ** Math.max(0, attempts));
}

export function isSubscriptionGone(statusCode: number | undefined): boolean {
  return statusCode === 404 || statusCode === 410;
}
