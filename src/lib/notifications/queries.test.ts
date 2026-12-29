import { describe, expect, it } from "vitest";
import { buildNotificationInboxItem } from "./queries";

describe("notification inbox", () => {
  it("constrói a notificação de setlist com link para o evento", () => {
    const item = buildNotificationInboxItem({
      id: "n-1",
      type: "setlist_review_requested",
      scheduledAt: new Date("2026-12-28T10:00:00.000Z"),
      readAt: null,
      eventId: "ev-1",
      eventName: "Culto de Domingo",
      eventDate: "2026-12-28",
      rehearsalId: null,
      rehearsalName: null,
      replacesName: null,
      rehearsalDate: null,
      rehearsalWeekday: null,
      rehearsalStartTime: null,
      organizationName: null,
      subjectName: "Ana",
    });
    expect(item).toMatchObject({
      title: "Alterações ao setlist pendentes",
      body: "Ana propôs alterações ao setlist de Culto de Domingo.",
      href: "/eventos/ev-1",
    });
  });

  it("constrói a notificação de sumário de reunião com link para o evento", () => {
    const item = buildNotificationInboxItem({
      id: "n-summary",
      type: "event_meeting_summary",
      scheduledAt: new Date("2026-12-28T10:00:00.000Z"),
      readAt: null,
      eventId: "ev-1",
      eventName: "Reunião mensal",
      eventDate: "2026-12-28",
      rehearsalId: null,
      rehearsalName: null,
      replacesName: null,
      rehearsalDate: null,
      rehearsalWeekday: null,
      rehearsalStartTime: null,
      organizationName: null,
      subjectName: null,
    });
    expect(item).toMatchObject({
      title: "Sumário de reunião disponível",
      body: "Foi escrito o sumário de Reunião mensal, em 28/12/2026.",
      href: "/eventos/ev-1",
    });
  });

  it("constrói a notificação de sugestão removida", () => {
    const item = buildNotificationInboxItem({
      id: "n-2",
      type: "song_suggestion_removed",
      scheduledAt: new Date("2026-12-28T10:00:00.000Z"),
      readAt: new Date("2026-12-28T11:00:00.000Z"),
      eventId: null,
      eventName: null,
      eventDate: null,
      rehearsalId: null,
      rehearsalName: null,
      replacesName: null,
      rehearsalDate: null,
      rehearsalWeekday: null,
      rehearsalStartTime: null,
      organizationName: "Louvor",
      subjectName: null,
    });
    expect(item.title).toBe("Sugestão removida");
    expect(item.href).toBe("/");
  });

  it("clarifica o ensaio fixo substituído e o novo ensaio", () => {
    const base = {
      scheduledAt: new Date("2026-12-28T10:00:00.000Z"),
      readAt: null,
      eventId: null,
      eventName: null,
      eventDate: null,
      rehearsalId: "r-1",
      rehearsalName: "Extra",
      replacesName: "Ensaio de Quarta-Feira",
      rehearsalDate: "2026-12-31",
      rehearsalWeekday: null,
      rehearsalStartTime: "20:00",
      organizationName: null,
      subjectName: null,
    } as const;
    const replaced = buildNotificationInboxItem({
      ...base,
      id: "n-3",
      type: "rehearsal_replaced",
    });
    expect(replaced.body).toBe(
      "O ensaio fixo Ensaio de Quarta-Feira foi substituído por Extra, em 31/12/2026 às 20:00.",
    );
    const created = buildNotificationInboxItem({
      ...base,
      id: "n-4",
      type: "rehearsal_created",
      rehearsalName: "Ensaio de Quarta-Feira",
      replacesName: null,
      rehearsalDate: null,
      rehearsalWeekday: 3,
      rehearsalStartTime: "19:00",
    });
    expect(created).toMatchObject({
      title: "Novo ensaio",
      body: "Ensaio de Quarta-Feira, Quarta-feira às 19:00.",
    });
  });
});
