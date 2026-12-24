export type WorkerNotificationType =
  | "event_published"
  | "reminder_24h"
  | "reminder_day";

export function formatEventDate(value: string): string {
  const [year, month, day] = value.split("-");
  if (!year || !month || !day) return value;
  return `${day}/${month}/${year}`;
}

export function buildNotificationPayload(
  type: WorkerNotificationType,
  event: { id: string; name: string; eventDate: string },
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
  return {
    title: "Hoje tem escala",
    body: `Hoje participa no evento ${event.name}. Consulte o horário, as músicas e as suas atribuições.`,
    data: { url: `/eventos/${event.id}` },
  };
}

export function computeBackoffSeconds(attempts: number): number {
  return Math.min(3600, 60 * 2 ** Math.max(0, attempts));
}

export function isSubscriptionGone(statusCode: number | undefined): boolean {
  return statusCode === 404 || statusCode === 410;
}
