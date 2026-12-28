import { describe, expect, it } from "vitest";
import {
  buildNotificationPayload,
  computeBackoffSeconds,
  isSubscriptionGone,
} from "./notifications";

describe("worker notifications", () => {
  it("gera mensagens nos três momentos definidos", () => {
    const event = { id: "ev-1", name: "Culto de Domingo", eventDate: "2026-12-28" };
    expect(buildNotificationPayload("event_published", event)).toMatchObject({
      title: "Nova escala publicada",
      data: { url: "/eventos/ev-1" },
    });
    expect(buildNotificationPayload("reminder_24h", event).body).toContain(
      "Amanhã tem evento: Culto de Domingo.",
    );
    expect(buildNotificationPayload("reminder_day", event).body).toContain(
      "Hoje participa no evento Culto de Domingo.",
    );
    expect(buildNotificationPayload("event_updated", event)).toMatchObject({
      title: "Escala atualizada",
      data: { url: "/eventos/ev-1" },
    });
    expect(buildNotificationPayload("event_cancelled", event)).toMatchObject({
      title: "Escala cancelada",
      data: { url: "/eventos/ev-1" },
    });
    expect(
      buildNotificationPayload("member_unavailable", event, {
        name: "Ana",
        startDate: "2027-06-14",
        endDate: "2027-06-16",
      }),
    ).toMatchObject({
      title: "Membro indisponível",
      data: { url: "/eventos/ev-1" },
    });
    expect(
      buildNotificationPayload("member_available", event, {
        name: "Ana",
        startDate: "2027-06-14",
        endDate: "2027-06-16",
      }).title,
    ).toBe("Membro disponível novamente");
  });
  it("remove inscrições inexistentes e limita o backoff", () => {
    expect(isSubscriptionGone(404)).toBe(true);
    expect(isSubscriptionGone(410)).toBe(true);
    expect(isSubscriptionGone(500)).toBe(false);
    expect(computeBackoffSeconds(20)).toBe(3600);
  });
});
