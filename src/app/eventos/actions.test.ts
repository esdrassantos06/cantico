import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  requireLeader: vi.fn(),
  requireUser: vi.fn(),
  getDb: vi.fn(),
  revalidatePath: vi.fn(),
  revalidateEventViews: vi.fn(),
  invalidateExternalSongsCache: vi.fn(),
  syncEventNotifications: vi.fn(),
  notifySetlistReviewRequested: vi.fn(),
  notifySetlistReviewDecision: vi.fn(),
  notifyMeetingSummaryWritten: vi.fn(),
  notifyMemberSubstituted: vi.fn(),
  queueMemberAvailabilityNotification: vi.fn(),
  recordAudit: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/auth/session", () => ({
  requireAdmin: mocks.requireAdmin,
  requireLeader: mocks.requireLeader,
  requireUser: mocks.requireUser,
}));
vi.mock("@/lib/db", () => ({ getDb: mocks.getDb }));
vi.mock("@/lib/cache", () => ({
  revalidateEventViews: mocks.revalidateEventViews,
  invalidateExternalSongsCache: mocks.invalidateExternalSongsCache,
}));
vi.mock("@/lib/notifications/service", () => ({
  syncEventNotifications: mocks.syncEventNotifications,
  notifySetlistReviewRequested: mocks.notifySetlistReviewRequested,
  notifySetlistReviewDecision: mocks.notifySetlistReviewDecision,
  notifyMeetingSummaryWritten: mocks.notifyMeetingSummaryWritten,
  notifyMemberSubstituted: mocks.notifyMemberSubstituted,
  queueMemberAvailabilityNotification:
    mocks.queueMemberAvailabilityNotification,
}));
vi.mock("@/lib/security/audit", () => ({
  recordAudit: mocks.recordAudit,
}));

import {
  approveEventSetlistAction,
  deleteEventAction,
  rejectEventSetlistAction,
  duplicateEventAction,
  removeEventMinisterAction,
  setEventAvailabilityAction,
  setEventStatusAction,
  substituteEventMinisterAction,
  updateEventAction,
} from "./actions";

const eventId = "8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f";

function eventForm(fields: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

function mockSelectDb(rows: unknown[]) {
  const limit = vi.fn().mockResolvedValue(rows);
  const where = vi.fn().mockReturnValue({ limit });
  const from = vi.fn().mockReturnValue({ where });
  const select = vi.fn().mockReturnValue({ from });
  mocks.getDb.mockReturnValue({ select });
  return { select, limit };
}

function mockUpdateDb(returningRows: unknown[] = [{ id: eventId }]) {
  const returning = vi.fn().mockResolvedValue(returningRows);
  const where = vi.fn().mockReturnValue({ returning });
  const set = vi.fn().mockReturnValue({ where });
  const update = vi.fn().mockReturnValue({ set });
  mocks.getDb.mockReturnValue({ update });
  return { update, set, where, returning };
}

function mockDeleteDb(returningRows: unknown[]) {
  const returning = vi.fn().mockResolvedValue(returningRows);
  const where = vi.fn().mockReturnValue({ returning });
  const del = vi.fn().mockReturnValue({ where });
  mocks.getDb.mockReturnValue({ delete: del });
  return { delete: del, where, returning };
}

describe("event form actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireAdmin.mockResolvedValue({
      id: "admin-1",
      organizationId: "org-1",
    });
    mocks.requireLeader.mockResolvedValue({
      id: "admin-1",
      organizationId: "org-1",
    });
    mocks.requireUser.mockResolvedValue({ id: "admin-1", role: "admin" });
    mocks.recordAudit.mockResolvedValue(undefined);
    mocks.syncEventNotifications.mockResolvedValue(undefined);
  });

  it("finaliza a escala e devolve o resultado para o toast", async () => {
    const limit = vi.fn().mockResolvedValue([{ status: "draft" }]);
    const selectWhere = vi.fn().mockReturnValue({ limit });
    const from = vi.fn().mockReturnValue({ where: selectWhere });
    const select = vi.fn().mockReturnValue({ from });
    const db = mockUpdateDb();
    mocks.getDb.mockReturnValue({ select, update: db.update });

    const result = await setEventStatusAction({
      eventId,
      status: "finalized",
    });

    expect(result).toEqual({ success: "Escala finalizada." });
    expect(db.set).toHaveBeenCalledWith({ status: "finalized" });
    expect(mocks.syncEventNotifications).toHaveBeenCalledWith(eventId);
    expect(mocks.recordAudit).toHaveBeenCalledWith(
      expect.objectContaining({ action: "event.finalize", entityId: eventId }),
    );
    expect(mocks.revalidateEventViews).toHaveBeenCalledWith(eventId);
  });

  it("rejeita estado inválido sem aceder à base de dados", async () => {
    mockUpdateDb();
    const result = await setEventStatusAction({
      eventId: "invalido",
      status: "finalized",
    });
    expect(result.error).toBeTruthy();
    expect(mocks.getDb).not.toHaveBeenCalled();
  });

  it("atualiza o evento e devolve o identificador para navegação", async () => {
    const limit = vi.fn().mockResolvedValue([{ id: eventId }]);
    const selectWhere = vi.fn().mockReturnValue({ limit });
    const from = vi.fn().mockReturnValue({ where: selectWhere });
    const select = vi.fn().mockReturnValue({ from });
    const db = mockUpdateDb();
    mocks.getDb.mockReturnValue({ select, update: db.update });

    const result = await updateEventAction({
      id: eventId,
      name: "Culto de domingo",
      eventDate: "2026-12-28",
      startTime: "",
      responsibleId: "",
    });

    expect(result).toEqual({
      success: "Evento atualizado.",
      eventId,
    });
    expect(db.update).toHaveBeenCalled();
    expect(mocks.revalidateEventViews).toHaveBeenCalledWith(eventId);
  });

  it("guarda vários tipos de reunião no evento", async () => {
    const limit = vi.fn().mockResolvedValue([{ id: eventId, status: "draft" }]);
    const selectWhere = vi.fn().mockReturnValue({ limit });
    const from = vi.fn().mockReturnValue({ where: selectWhere });
    const select = vi.fn().mockReturnValue({ from });
    const db = mockUpdateDb();
    mocks.getDb.mockReturnValue({ select, update: db.update });

    const result = await updateEventAction({
      id: eventId,
      name: "Reunião mensal com ensaio técnico",
      eventDate: "2026-12-28",
      startTime: "",
      responsibleId: "",
      eventType: "meeting",
      meetingTypes: ["monthly_meeting", "technical_rehearsal"],
    });

    expect(result).toEqual({
      success: "Evento atualizado.",
      eventId,
    });
    expect(db.set).toHaveBeenCalledWith(
      expect.objectContaining({
        eventType: "meeting",
        meetingType: JSON.stringify(["monthly_meeting", "technical_rehearsal"]),
      }),
    );
  });

  it("notifica todos quando o sumário da reunião é escrito ou alterado", async () => {
    const limit = vi
      .fn()
      .mockResolvedValue([
        { id: eventId, status: "draft", meetingSummary: null },
      ]);
    const selectWhere = vi.fn().mockReturnValue({ limit });
    const from = vi.fn().mockReturnValue({ where: selectWhere });
    const select = vi.fn().mockReturnValue({ from });
    const db = mockUpdateDb();
    mocks.getDb.mockReturnValue({ select, update: db.update });

    const blocks = [
      { type: "heading" as const, text: "Decisões" },
      { type: "paragraph" as const, text: "Resumo da reunião." },
    ];
    const result = await updateEventAction({
      id: eventId,
      name: "Reunião mensal",
      eventDate: "2026-12-28",
      startTime: "",
      responsibleId: "",
      eventType: "meeting",
      meetingTypes: ["monthly_meeting"],
      meetingSummary: blocks,
    });

    expect(result).toEqual({ success: "Evento atualizado.", eventId });
    expect(db.set).toHaveBeenCalledWith(
      expect.objectContaining({
        meetingSummary: blocks,
      }),
    );
    expect(mocks.notifyMeetingSummaryWritten).toHaveBeenCalledWith({
      eventId,
      blocks,
    });
  });

  it("não reenvia notificação quando o sumário não muda", async () => {
    const blocks = [{ type: "paragraph" as const, text: "Resumo." }];
    const limit = vi
      .fn()
      .mockResolvedValue([
        { id: eventId, status: "draft", meetingSummary: blocks },
      ]);
    const selectWhere = vi.fn().mockReturnValue({ limit });
    const from = vi.fn().mockReturnValue({ where: selectWhere });
    const select = vi.fn().mockReturnValue({ from });
    const db = mockUpdateDb();
    mocks.getDb.mockReturnValue({ select, update: db.update });

    await updateEventAction({
      id: eventId,
      name: "Reunião mensal",
      eventDate: "2026-12-28",
      startTime: "",
      responsibleId: "",
      eventType: "meeting",
      meetingTypes: ["monthly_meeting"],
      meetingSummary: blocks,
    });

    expect(mocks.notifyMeetingSummaryWritten).not.toHaveBeenCalled();
  });

  it("prepara a duplicação devolvendo o evento de origem", async () => {
    mockSelectDb([{ id: eventId }]);

    const result = await duplicateEventAction(eventForm({ eventId }));

    expect(result).toEqual({
      success: "Escolha a nova data para duplicar.",
      eventId,
    });

    mockSelectDb([]);
    expect(await duplicateEventAction(eventForm({ eventId }))).toEqual({
      error: "Evento não encontrado.",
    });
  });

  it("exclui o evento e devolve o resultado para o toast", async () => {
    const db = mockDeleteDb([{ id: eventId, name: "Culto" }]);

    const result = await deleteEventAction(eventForm({ eventId }));

    expect(result).toEqual({ success: "Evento eliminado." });
    expect(db.delete).toHaveBeenCalled();
    expect(mocks.recordAudit).toHaveBeenCalledWith(
      expect.objectContaining({ action: "event.delete", entityId: eventId }),
    );
    expect(mocks.revalidateEventViews).toHaveBeenCalledWith(eventId);

    mockDeleteDb([]);
    expect(await deleteEventAction(eventForm({ eventId }))).toEqual({
      error: "Evento não encontrado.",
    });
  });

  it("substitui um membro da equipa e devolve o resultado", async () => {
    const limit = vi
      .fn()
      .mockResolvedValueOnce([{ id: eventId }])
      .mockResolvedValueOnce([{ id: "user-2" }])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]);
    const where = vi.fn().mockReturnValue({ limit });
    const innerJoin = vi.fn().mockReturnValue({ where });
    const from = vi.fn().mockReturnValue({ where, innerJoin });
    const select = vi.fn().mockReturnValue({ from });
    const returning = vi.fn().mockResolvedValue([{ id: "row-1" }]);
    const updateWhere = vi.fn().mockReturnValue({ returning });
    const updateSet = vi.fn().mockReturnValue({ where: updateWhere });
    const update = vi.fn().mockReturnValue({ set: updateSet });
    mocks.getDb.mockReturnValue({ select, update });

    const data = eventForm({
      eventId,
      fromUserId: "user-1",
      toUserId: "user-2",
    });
    const result = await substituteEventMinisterAction(data);

    expect(result).toEqual({ success: "Membro substituído." });
    expect(updateSet).toHaveBeenCalledWith(
      expect.objectContaining({ userId: "user-2" }),
    );
    expect(mocks.syncEventNotifications).toHaveBeenCalledWith(eventId, {
      notifyUpdate: true,
    });
    expect(mocks.queueMemberAvailabilityNotification).toHaveBeenCalled();
    expect(mocks.notifyMemberSubstituted).toHaveBeenCalledWith({
      eventId,
      userId: "user-1",
    });
    expect(mocks.revalidateEventViews).toHaveBeenCalledWith(eventId);

    expect(
      await substituteEventMinisterAction(
        eventForm({
          eventId,
          fromUserId: "user-1",
          toUserId: "user-1",
        }),
      ),
    ).toEqual({ error: "Escolha um membro diferente para substituir." });
  });

  it("remove um membro da equipa e devolve o resultado", async () => {
    function mockRemoveDb(deleted: { id: string }[]) {
      const eventLimit = vi.fn().mockResolvedValue([{ id: eventId }]);
      const eventWhere = vi.fn().mockReturnValue({ limit: eventLimit });
      const eventFrom = vi.fn().mockReturnValue({ where: eventWhere });
      const select = vi.fn().mockReturnValue({ from: eventFrom });
      const returning = vi.fn().mockResolvedValue(deleted);
      const where = vi.fn().mockReturnValue({ returning });
      const del = vi.fn().mockReturnValue({ where });
      mocks.getDb.mockReturnValue({ select, delete: del });
      return { delete: del };
    }

    const db = mockRemoveDb([{ id: "row-1" }]);

    const result = await removeEventMinisterAction(
      eventForm({ eventId, userId: "user-1" }),
    );

    expect(result).toEqual({ success: "Membro removido da equipa." });
    expect(db.delete).toHaveBeenCalled();
    expect(mocks.syncEventNotifications).toHaveBeenCalledWith(eventId, {
      notifyUpdate: true,
    });
    expect(mocks.revalidateEventViews).toHaveBeenCalledWith(eventId);

    mockRemoveDb([]);
    expect(
      await removeEventMinisterAction(eventForm({ eventId, userId: "user-1" })),
    ).toEqual({ error: "Membro não encontrado na equipa." });
  });

  it("bloqueia volta a estar disponível depois de substituído", async () => {
    mocks.requireUser.mockResolvedValue({
      id: "user-1",
      organizationId: "org-1",
      activeOrganizationId: "org-1",
      isSuborganization: false,
      role: "member",
    });
    const limit = vi
      .fn()
      .mockResolvedValueOnce([
        { id: eventId, status: "finalized", eventDate: "2099-12-28" },
      ])
      .mockResolvedValueOnce([{ id: "unavail-1", substitutedAt: new Date() }]);
    const where = vi.fn().mockReturnValue({ limit });
    const from = vi.fn().mockReturnValue({ where });
    const select = vi.fn().mockReturnValue({ from });
    mocks.getDb.mockReturnValue({ select });

    const result = await setEventAvailabilityAction({
      eventId,
      available: true,
    });
    expect(result.error).toContain("substituído");
    expect(mocks.queueMemberAvailabilityNotification).not.toHaveBeenCalled();
  });

  it("só permite marcar indisponibilidade a membros escalados", async () => {
    mocks.requireUser.mockResolvedValue({
      id: "user-1",
      organizationId: "org-1",
      activeOrganizationId: "org-1",
      isSuborganization: false,
      role: "member",
    });
    const limit = vi
      .fn()
      .mockResolvedValueOnce([
        { id: eventId, status: "finalized", eventDate: "2099-12-28" },
      ])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]);
    const where = vi.fn().mockReturnValue({ limit });
    const from = vi.fn().mockReturnValue({ where });
    const select = vi.fn().mockReturnValue({ from });
    mocks.getDb.mockReturnValue({ select });

    const result = await setEventAvailabilityAction({
      eventId,
      available: false,
    });
    expect(result.error).toContain("Só membros escalados");
  });
});

describe("setlist review actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireLeader.mockResolvedValue({
      id: "leader-1",
      role: "leader",
      organizationId: "org-1",
      isSuborganization: false,
      activeOrganizationId: "org-1",
    });
    mocks.requireUser.mockResolvedValue({
      id: "leader-1",
      role: "leader",
      organizationId: "org-1",
    });
    mocks.recordAudit.mockResolvedValue(undefined);
    mocks.syncEventNotifications.mockResolvedValue(undefined);
  });

  function mockTransactionDb(
    review: { eventId: string; requestedBy?: string | null }[],
    snapshot: unknown[] = [],
  ) {
    const tx = {
      select: vi
        .fn()
        .mockReturnValueOnce({
          from: () => ({
            where: () => ({
              limit: () => ({
                for: vi.fn().mockResolvedValue([{ id: eventId }]),
              }),
            }),
          }),
        })
        .mockReturnValueOnce({
          from: () => ({
            where: () => ({
              limit: vi
                .fn()
                .mockResolvedValue(
                  review.length > 0 ? [{ ...review[0], snapshot }] : [],
                ),
            }),
          }),
        }),
      delete: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue(undefined),
      }),
      insert: vi
        .fn()
        .mockReturnValue({ values: vi.fn().mockResolvedValue(undefined) }),
    };
    mocks.getDb.mockReturnValue({
      transaction: vi.fn(
        async (callback: (txArg: typeof tx) => Promise<unknown>) =>
          callback(tx),
      ),
    });
    return tx;
  }

  it("aceita alterações pendentes e notifica os participantes", async () => {
    const tx = mockTransactionDb([{ eventId, requestedBy: "user-1" }]);

    const result = await approveEventSetlistAction({ eventId });

    expect(result).toEqual({ success: "Alterações ao setlist aceites." });
    expect(tx.delete).toHaveBeenCalled();
    expect(mocks.syncEventNotifications).toHaveBeenCalledWith(eventId, {
      notifyUpdate: true,
    });
    expect(mocks.notifySetlistReviewDecision).toHaveBeenCalledWith({
      eventId,
      requestedBy: "user-1",
      approved: true,
    });
    expect(mocks.recordAudit).toHaveBeenCalledWith(
      expect.objectContaining({ action: "event_setlist.approve" }),
    );
  });

  it("rejeita alterações, repõe o snapshot e não notifica", async () => {
    const tx = mockTransactionDb([{ eventId, requestedBy: "user-1" }], []);

    const result = await rejectEventSetlistAction({ eventId });

    expect(result).toEqual({ success: "Alterações ao setlist rejeitadas." });
    expect(tx.delete).toHaveBeenCalledTimes(2);
    expect(mocks.syncEventNotifications).not.toHaveBeenCalled();
    expect(mocks.notifySetlistReviewDecision).toHaveBeenCalledWith({
      eventId,
      requestedBy: "user-1",
      approved: false,
    });
    expect(mocks.recordAudit).toHaveBeenCalledWith(
      expect.objectContaining({ action: "event_setlist.reject" }),
    );
  });

  it("devolve erro quando não há alterações pendentes", async () => {
    mockTransactionDb([]);
    expect(await approveEventSetlistAction({ eventId })).toEqual({
      error: "Não há alterações pendentes no setlist.",
    });

    mockTransactionDb([]);
    expect(await rejectEventSetlistAction({ eventId })).toEqual({
      error: "Não há alterações pendentes no setlist.",
    });
  });
});
