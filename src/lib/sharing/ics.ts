export const CALENDAR_TIMEZONE = "Europe/Lisbon";

export type CalendarEventInput = {
  id: string;
  name: string;
  eventDate: string;
  startTime: string | null;
  calendarSequence: number;
  description?: string | null;
};

export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

export function foldIcsLine(line: string): string {
  const maxOctets = 75;
  if (Buffer.byteLength(line, "utf8") <= maxOctets) return line;

  const chunks: string[] = [];
  let current = "";
  let currentBytes = 0;

  for (const char of line) {
    const bytes = Buffer.byteLength(char, "utf8");
    if (currentBytes + bytes > maxOctets) {
      chunks.push(current);
      current = ` ${char}`;
      currentBytes = 1 + bytes;
    } else {
      current += char;
      currentBytes += bytes;
    }
  }
  chunks.push(current);
  return chunks.join("\r\n");
}

function formatUtc(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(
    date.getUTCDate(),
  )}T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(
    date.getUTCSeconds(),
  )}Z`;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date.getTime());
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function formatDate(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(
    date.getUTCDate(),
  )}`;
}

function parseDateParts(eventDate: string): [number, number, number] {
  const [year, month, day] = eventDate.split("-").map(Number);
  return [year, month, day];
}

function formatLocalDateTime(eventDate: string, startTime: string): string {
  const [year, month, day] = parseDateParts(eventDate);
  const [hours, minutes] = startTime.split(":").map(Number);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${year}${pad(month)}${pad(day)}T${pad(hours)}${pad(minutes)}00`;
}

function addOneHourLocal(eventDate: string, startTime: string): string {
  const [year, month, day] = parseDateParts(eventDate);
  const [hours, minutes] = startTime.split(":").map(Number);
  const end = new Date(Date.UTC(year, month - 1, day, hours + 1, minutes));
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${end.getUTCFullYear()}${pad(end.getUTCMonth() + 1)}${pad(
    end.getUTCDate(),
  )}T${pad(end.getUTCHours())}${pad(end.getUTCMinutes())}00`;
}

const LISBON_TIMEZONE_LINES = [
  "BEGIN:VTIMEZONE",
  `TZID:${CALENDAR_TIMEZONE}`,
  "X-LIC-LOCATION:Europe/Lisbon",
  "BEGIN:DAYLIGHT",
  "TZOFFSETFROM:+0000",
  "TZOFFSETTO:+0100",
  "TZNAME:WEST",
  "DTSTART:19700329T010000",
  "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU",
  "END:DAYLIGHT",
  "BEGIN:STANDARD",
  "TZOFFSETFROM:+0100",
  "TZOFFSETTO:+0000",
  "TZNAME:WET",
  "DTSTART:19701025T020000",
  "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU",
  "END:STANDARD",
  "END:VTIMEZONE",
];

export function buildEventIcs(
  event: CalendarEventInput,
  options: { domain: string; now?: Date },
): string {
  const now = options.now ?? new Date();
  const domain = options.domain.trim() || "localhost";
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Cantico//Cantico//PT",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    ...LISBON_TIMEZONE_LINES,
    "BEGIN:VEVENT",
    `UID:evento-${event.id}@${domain}`,
    `DTSTAMP:${formatUtc(now)}`,
    `SEQUENCE:${Math.max(0, Math.trunc(event.calendarSequence))}`,
  ];

  if (event.startTime) {
    lines.push(
      `DTSTART;TZID=${CALENDAR_TIMEZONE}:${formatLocalDateTime(
        event.eventDate,
        event.startTime,
      )}`,
      `DTEND;TZID=${CALENDAR_TIMEZONE}:${addOneHourLocal(
        event.eventDate,
        event.startTime,
      )}`,
    );
  } else {
    const [year, month, day] = parseDateParts(event.eventDate);
    const start = new Date(Date.UTC(year, month - 1, day));
    lines.push(
      `DTSTART;VALUE=DATE:${formatDate(start)}`,
      `DTEND;VALUE=DATE:${formatDate(addDays(start, 1))}`,
    );
  }

  lines.push(
    `SUMMARY:${escapeIcsText(event.name)}`,
    `DESCRIPTION:${escapeIcsText(
      event.description ?? "Escala publicada no Cântico.",
    )}`,
    "STATUS:CONFIRMED",
    "END:VEVENT",
    "END:VCALENDAR",
  );

  return `${lines.map(foldIcsLine).join("\r\n")}\r\n`;
}
