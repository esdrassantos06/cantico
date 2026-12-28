import { describe, expect, it } from "vitest";
import {
  computeBackoffSeconds,
  getEventInstant,
  getReminderSchedule,
  notificationJobKey,
} from "./policy";

describe("notifications policy", () => {
  it("calcula instantes no fuso Europe/Lisbon com horário de verão", () => {
    const winter = getEventInstant(
      "2026-01-10",
      "10:00",
      "Europe/Lisbon",
      "10:00",
    );
    expect(winter.toISOString()).toBe("2026-01-10T10:00:00.000Z");

    const summer = getEventInstant(
      "2026-07-10",
      "10:00",
      "Europe/Lisbon",
      "10:00",
    );
    expect(summer.toISOString()).toBe("2026-07-10T09:00:00.000Z");
  });

  it("usa o horário padrão quando o evento não tem hora", () => {
    const instant = getEventInstant(
      "2026-01-10",
      null,
      "Europe/Lisbon",
      "09:30",
    );
    expect(instant.toISOString()).toBe("2026-01-10T09:30:00.000Z");
  });

  it("agenda lembrete de 24h antes e no dia do evento", () => {
    const schedule = getReminderSchedule(
      "2026-01-10",
      "10:00",
      "Europe/Lisbon",
      "10:00",
    );
    expect(schedule.reminderDayAt.toISOString()).toBe(
      "2026-01-10T10:00:00.000Z",
    );
    expect(schedule.reminder24hAt.toISOString()).toBe(
      "2026-01-09T10:00:00.000Z",
    );
  });

  it("gera chaves de idempotência distintas por tipo e data", () => {
    expect(notificationJobKey("event_published", "ev", "u")).toBe(
      "event_published:ev:u",
    );
    expect(notificationJobKey("event_cancelled", "ev", "u")).toBe(
      "event_cancelled:ev:u",
    );
    expect(notificationJobKey("reminder_24h", "ev", "u", 1)).not.toBe(
      notificationJobKey("reminder_24h", "ev", "u", 2),
    );
    expect(notificationJobKey("event_updated", "ev", "u", 1)).toBe(
      "event_updated:ev:u:1",
    );
    expect(notificationJobKey("event_updated", "ev", "u", 2)).not.toBe(
      notificationJobKey("event_updated", "ev", "u", 1),
    );
  });

  it("aplica espera progressiva limitada nas tentativas", () => {
    expect(computeBackoffSeconds(0)).toBe(60);
    expect(computeBackoffSeconds(2)).toBe(240);
    expect(computeBackoffSeconds(20)).toBe(3600);
  });
});
