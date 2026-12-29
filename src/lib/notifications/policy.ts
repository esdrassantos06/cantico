export const NOTIFICATION_TYPES = [
  "event_published",
  "reminder_24h",
  "reminder_day",
  "event_updated",
  "event_cancelled",
  "member_unavailable",
  "member_available",
  "rehearsal_created",
  "rehearsal_replaced",
  "rehearsal_updated",
  "rehearsal_cancelled",
  "rehearsal_reminder_24h",
  "setlist_review_requested",
  "setlist_review_approved",
  "setlist_review_rejected",
  "song_suggestion_created",
  "song_suggestion_added",
  "song_suggestion_removed",
  "member_approval_requested",
  "member_substituted",
  "event_meeting_summary",
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const EVENT_UPDATE_GROUPING_MS = 2 * 60 * 1000;

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export function getEventInstant(
  eventDate: string,
  startTime: string | null,
  timeZone: string,
  defaultTime: string,
): Date {
  const [year, month, day] = eventDate.split("-").map(Number);
  const time =
    startTime && TIME_PATTERN.test(startTime) ? startTime : defaultTime;
  const [hours, minutes] = time.split(":").map(Number);
  const utcGuess = Date.UTC(year, month - 1, day, hours, minutes);
  let timestamp = utcGuess;

  for (let pass = 0; pass < 2; pass += 1) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).formatToParts(new Date(timestamp));
    const values = Object.fromEntries(
      parts.map((part) => [part.type, part.value]),
    );
    const asUtc = Date.UTC(
      Number(values.year),
      Number(values.month) - 1,
      Number(values.day),
      Number(values.hour),
      Number(values.minute),
      Number(values.second),
    );
    timestamp = utcGuess - (asUtc - timestamp);
  }

  return new Date(timestamp);
}

export function getReminderSchedule(
  eventDate: string,
  startTime: string | null,
  timeZone: string,
  defaultTime: string,
) {
  const eventInstant = getEventInstant(
    eventDate,
    startTime,
    timeZone,
    defaultTime,
  );
  return {
    eventInstant,
    reminder24hAt: new Date(eventInstant.getTime() - 24 * 60 * 60 * 1000),
    reminderDayAt: eventInstant,
  };
}

export function notificationJobKey(
  type: NotificationType,
  eventId: string,
  userId: string,
  eventInstantMs?: number,
): string {
  if (type === "event_published" || type === "event_cancelled") {
    return `${type}:${eventId}:${userId}`;
  }
  return `${type}:${eventId}:${userId}:${eventInstantMs ?? 0}`;
}

export function availabilityNotificationJobKey(
  type: "member_unavailable" | "member_available",
  eventId: string,
  recipientUserId: string,
  subjectUserId: string,
  timestampMs: number,
): string {
  return `${type}:${eventId}:${recipientUserId}:${subjectUserId}:${timestampMs}`;
}

export function computeBackoffSeconds(attempts: number): number {
  return Math.min(3600, 60 * 2 ** Math.max(0, attempts));
}
