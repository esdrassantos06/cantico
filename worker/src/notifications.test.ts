import { describe, expect, it } from "vitest";
import {
  buildNotificationPayload,
  buildOrganizationNotificationPayload,
  buildRehearsalNotificationPayload,
  buildSetlistNotificationPayload,
  buildSubstitutionNotificationPayload,
  computeBackoffSeconds,
  isSubscriptionGone,
} from "./notifications";

describe("worker notifications", () => {
  it("gera mensagens nos três momentos definidos", () => {
    const event = {
      id: "ev-1",
      name: "Culto de Domingo",
      eventDate: "2026-12-28",
    };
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
      buildNotificationPayload("event_meeting_summary", event),
    ).toMatchObject({
      title: "Sumário de reunião disponível",
      body: "Foi escrito o sumário de Culto de Domingo, no dia 28/12/2026.",
      data: { url: "/eventos/ev-1" },
    });
    expect(
      buildNotificationPayload("member_unavailable", event, {
        name: "Ana",
        startDate: "2026-12-28",
        endDate: "2026-12-28",
      }),
    ).toMatchObject({
      title: "Membro indisponível",
      body: "Ana indicou indisponibilidade para o evento Culto de Domingo, no dia 28/12/2026.",
      data: { url: "/eventos/ev-1" },
    });
    expect(
      buildNotificationPayload("member_available", event, {
        name: "Ana",
        startDate: "2026-12-28",
        endDate: "2026-12-28",
      }),
    ).toMatchObject({
      title: "Membro disponível novamente",
      body: "A indisponibilidade de Ana para o evento Culto de Domingo, no dia 28/12/2026, foi resolvida.",
    });
  });
  it("gera payloads de setlist, sugestões e pedidos de adesão", () => {
    const event = { id: "ev-1", name: "Culto de Domingo" };
    expect(
      buildSetlistNotificationPayload("setlist_review_requested", event, "Ana"),
    ).toMatchObject({
      title: "Alterações ao setlist pendentes",
      body: "Ana propôs alterações ao setlist de Culto de Domingo.",
      data: { url: "/eventos/ev-1" },
    });
    expect(
      buildSetlistNotificationPayload("setlist_review_approved", event).title,
    ).toBe("Alterações ao setlist aceites");
    expect(
      buildSetlistNotificationPayload("setlist_review_rejected", event).title,
    ).toBe("Alterações ao setlist rejeitadas");
    expect(
      buildOrganizationNotificationPayload("song_suggestion_created", "Louvor"),
    ).toMatchObject({
      title: "Nova sugestão de louvor",
      data: { url: "/" },
    });
    expect(
      buildOrganizationNotificationPayload("song_suggestion_added", "Louvor")
        .body,
    ).toContain("adicionada ao repertório de Louvor");
    expect(
      buildOrganizationNotificationPayload(
        "member_approval_requested",
        "Louvor",
      ),
    ).toMatchObject({
      title: "Novo pedido de adesão",
      data: { url: "/admin/convites" },
    });
    expect(
      buildOrganizationNotificationPayload("song_suggestion_removed", "Louvor")
        .title,
    ).toBe("Sugestão removida");
  });

  it("remove inscrições inexistentes e limita o backoff", () => {
    expect(isSubscriptionGone(404)).toBe(true);
    expect(isSubscriptionGone(410)).toBe(true);
    expect(isSubscriptionGone(500)).toBe(false);
    expect(computeBackoffSeconds(20)).toBe(3600);
  });

  it("gera payloads de ensaio substituído, atualizado e cancelado", () => {
    const rehearsal = {
      id: "r-1",
      name: "Ensaio Extraordinário",
      kind: "extraordinary",
      date: "2027-06-15",
      weekday: null,
      startTime: "20:00",
      replacesName: "Ensaio de Quinta",
    };
    expect(
      buildRehearsalNotificationPayload("rehearsal_replaced", rehearsal),
    ).toMatchObject({
      title: "Ensaio substituído",
      body: "O ensaio fixo Ensaio de Quinta foi substituído por Ensaio Extraordinário, em 15/06/2027 às 20:00.",
      data: { url: "/ensaios" },
    });
    expect(
      buildRehearsalNotificationPayload("rehearsal_created", {
        ...rehearsal,
        kind: "fixed",
        date: null,
        weekday: 4,
      }),
    ).toMatchObject({
      title: "Novo ensaio",
      body: "Ensaio Extraordinário, Quinta-feira às 20:00.",
    });
    expect(
      buildRehearsalNotificationPayload("rehearsal_updated", {
        ...rehearsal,
        kind: "fixed",
        date: null,
        weekday: 4,
      }).body,
    ).toContain("Quinta-feira às 20:00, foi alterado.");
    expect(
      buildRehearsalNotificationPayload("rehearsal_cancelled", rehearsal).body,
    ).toBe("Ensaio Extraordinário, 15/06/2027 às 20:00, foi cancelado.");
    expect(
      buildRehearsalNotificationPayload("rehearsal_reminder_24h", rehearsal),
    ).toMatchObject({
      title: "Lembrete de ensaio",
      body: "Amanhã há ensaio: Ensaio Extraordinário, 15/06/2027 às 20:00.",
      data: { url: "/ensaios" },
    });
    expect(
      buildSubstitutionNotificationPayload({ id: "ev-1", name: "Culto" }),
    ).toMatchObject({
      title: "Foste substituído",
      data: { url: "/eventos/ev-1" },
    });
  });
});
