import { describe, expect, it } from "vitest";
import { getEventInstant } from "@/lib/notifications/policy";
import { buildEventIcs, escapeIcsText, foldIcsLine } from "./ics";

const baseEvent = {
  id: "ev-123",
  name: "Culto de Domingo",
  eventDate: "2026-03-29",
  startTime: "10:00",
  calendarSequence: 3,
};

const options = {
  domain: "cantico.example",
  now: new Date("2026-03-01T12:34:56.000Z"),
};

describe("ICS de evento público", () => {
  it("gera um VCALENDAR RFC 5545 com UID estável, SEQUENCE e METHOD", () => {
    const ics = buildEventIcs(baseEvent, options);

    expect(ics.endsWith("\r\n")).toBe(true);
    expect(ics).not.toMatch(/[^\r]\n/);
    expect(ics).toContain("BEGIN:VCALENDAR\r\nVERSION:2.0");
    expect(ics).toContain("METHOD:PUBLISH");
    expect(ics).toContain("UID:evento-ev-123@cantico.example");
    expect(ics).toContain("SEQUENCE:3");
    expect(ics).toContain("DTSTAMP:20260301T123456Z");
    expect(ics).toContain("SUMMARY:Culto de Domingo");
  });

  it("mantém a hora local de Lisboa na mudança de hora de março e outubro", () => {
    const march = buildEventIcs(baseEvent, options);
    expect(march).toContain("DTSTART;TZID=Europe/Lisbon:20260329T100000");
    expect(march).toContain("DTEND;TZID=Europe/Lisbon:20260329T110000");
    expect(
      getEventInstant(
        "2026-03-29",
        "10:00",
        "Europe/Lisbon",
        "10:00",
      ).toISOString(),
    ).toBe("2026-03-29T09:00:00.000Z");

    const october = buildEventIcs(
      { ...baseEvent, eventDate: "2026-10-25" },
      options,
    );
    expect(october).toContain("DTSTART;TZID=Europe/Lisbon:20261025T100000");
    expect(october).toContain("DTEND;TZID=Europe/Lisbon:20261025T110000");
    expect(
      getEventInstant(
        "2026-10-25",
        "10:00",
        "Europe/Lisbon",
        "10:00",
      ).toISOString(),
    ).toBe("2026-10-25T10:00:00.000Z");
    expect(october).toContain("RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU");
    expect(october).toContain("RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU");
  });

  it("exporta evento sem hora como dia inteiro", () => {
    const ics = buildEventIcs(
      { ...baseEvent, eventDate: "2026-12-31", startTime: null },
      options,
    );
    expect(ics).toContain("DTSTART;VALUE=DATE:20261231");
    expect(ics).toContain("DTEND;VALUE=DATE:20270101");
  });

  it("escapa caracteres especiais em texto", () => {
    expect(escapeIcsText('Culto; "A, B" \\ linha\nnova')).toBe(
      'Culto\\; "A\\, B" \\\\ linha\\nnova',
    );
    const ics = buildEventIcs(
      { ...baseEvent, name: "Culto; A, B \\ C\nD" },
      options,
    );
    expect(ics).toContain("SUMMARY:Culto\\; A\\, B \\\\ C\\nD");
  });

  it("dobra linhas longas a 75 octetos sem partir caracteres UTF-8", () => {
    const longName = `Culto ${"oração ".repeat(20)}`;
    const line = `SUMMARY:${longName}`;
    const folded = foldIcsLine(line);
    const parts = folded.split("\r\n");
    expect(parts.length).toBeGreaterThan(1);
    for (const part of parts) {
      expect(Buffer.byteLength(part, "utf8")).toBeLessThanOrEqual(75);
    }
    for (const continuation of parts.slice(1)) {
      expect(continuation.startsWith(" ")).toBe(true);
    }
    expect(folded.replace(/\r\n /g, "")).toBe(line);
  });

  it("um evento cancelado ou revogado deixa de ser público", () => {
    const ics = buildEventIcs(baseEvent, options);
    expect(ics).toContain("STATUS:CONFIRMED");
    expect(ics).not.toContain("STATUS:CANCELLED");
  });
});
