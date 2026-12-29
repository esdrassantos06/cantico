import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  getDb: vi.fn(),
  revalidatePath: vi.fn(),
  revalidateEventViews: vi.fn(),
  requestPasswordReset: vi.fn(),
  parseServerEnv: vi.fn(),
  parsePublicEnv: vi.fn(),
  sendNoticeEmail: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/auth/session", () => ({ requireAdmin: mocks.requireAdmin }));
vi.mock("@/lib/auth/server", () => ({
  getAuth: () => ({
    api: { requestPasswordReset: mocks.requestPasswordReset },
  }),
}));
vi.mock("@/lib/db", () => ({ getDb: mocks.getDb }));
vi.mock("@/lib/cache", () => ({
  revalidateEventViews: mocks.revalidateEventViews,
}));
vi.mock("@/lib/env", () => ({
  parseServerEnv: mocks.parseServerEnv,
  parsePublicEnv: mocks.parsePublicEnv,
}));
vi.mock("@/lib/email/brevo", () => ({
  sendNoticeEmail: mocks.sendNoticeEmail,
}));
vi.mock("@/lib/security/audit", () => ({
  recordAudit: vi.fn().mockResolvedValue(undefined),
}));

import { resetRateLimits } from "@/lib/security/rate-limit";
import {
  anonymizeMemberAction,
  assignMinistryAction,
  createMinistryAction,
  deleteMemberAction,
  deleteMinistryAction,
  removeMinistryAssignmentAction,
  sendPasswordResetAction,
  setUserRoleAction,
} from "./actions";

function formData(userId: string, role: string): FormData {
  const data = new FormData();
  data.set("userId", userId);
  data.set("role", role);
  return data;
}

function mockDb({
  otherAdmins = [],
  updated = [],
}: {
  otherAdmins?: { id: string }[];
  updated?: { role: string }[];
}) {
  const returning = vi.fn().mockResolvedValue(updated);
  const updateWhere = vi.fn().mockReturnValue({ returning });
  const set = vi.fn().mockReturnValue({ where: updateWhere });
  const update = vi.fn().mockReturnValue({ set });
  const selectWhere = vi.fn().mockResolvedValue(otherAdmins);
  const from = vi.fn().mockReturnValue({ where: selectWhere });
  const select = vi.fn().mockReturnValue({ from });
  mocks.getDb.mockReturnValue({ select, update });
  return { update, set, updateWhere, returning, select, selectWhere };
}

function mockDeleteDb(
  deleted: { id: string }[],
  member: { name: string; email: string }[] = [
    { name: "Ana", email: "ana@igreja.org" },
  ],
) {
  const returning = vi.fn().mockResolvedValue(deleted);
  const where = vi.fn().mockReturnValue({ returning });
  const del = vi.fn().mockReturnValue({ where });
  const limit = vi.fn().mockResolvedValue(member);
  const selectWhere = vi.fn().mockReturnValue({ limit });
  const from = vi.fn().mockReturnValue({ where: selectWhere });
  const select = vi.fn().mockReturnValue({ from });
  mocks.getDb.mockReturnValue({ select, delete: del });
  return { delete: del, where, returning, select };
}

function mockFindMemberDb(member: { email: string }[]) {
  const limit = vi.fn().mockResolvedValue(member);
  const where = vi.fn().mockReturnValue({ limit });
  const innerJoin = vi.fn().mockReturnValue({ where });
  const from = vi.fn().mockReturnValue({ where, innerJoin });
  const select = vi.fn().mockReturnValue({ from });
  mocks.getDb.mockReturnValue({ select });
  return { select, from, where, limit };
}

describe("sendPasswordResetAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetRateLimits();
    mocks.requireAdmin.mockResolvedValue({
      id: "admin-1",
      organizationId: "org-1",
    });
    mocks.parseServerEnv.mockReturnValue({
      BETTER_AUTH_URL: "https://app.example.com",
    });
  });

  it("mostra erro quando o membro não existe", async () => {
    mockFindMemberDb([]);

    const result = await sendPasswordResetAction(formData("missing-user", ""));

    expect(result).toEqual({ error: "Membro não encontrado." });
    expect(mocks.requestPasswordReset).not.toHaveBeenCalled();
  });

  it("envia o link de recuperação para o email do membro", async () => {
    mockFindMemberDb([{ email: "ana@igreja.org" }]);
    mocks.requestPasswordReset.mockResolvedValue({ status: true });

    const result = await sendPasswordResetAction(formData("user-1", ""));

    expect(result).toEqual({ ok: true });
    expect(mocks.requestPasswordReset).toHaveBeenCalledWith({
      body: {
        email: "ana@igreja.org",
        redirectTo: "https://app.example.com/redefinir",
      },
    });
  });

  it("devolve erro quando o envio falha", async () => {
    mockFindMemberDb([{ email: "ana@igreja.org" }]);
    mocks.requestPasswordReset.mockRejectedValue(new Error("brevo down"));

    const result = await sendPasswordResetAction(formData("user-1", ""));

    expect(result).toEqual({
      error: "Não foi possível enviar o email de recuperação de palavra-passe.",
    });
  });

  it("impede reenviar o email dentro da janela de 1 minuto", async () => {
    mockFindMemberDb([{ email: "ana@igreja.org" }]);
    mocks.requestPasswordReset.mockResolvedValue({ status: true });

    const first = await sendPasswordResetAction(formData("user-1", ""));
    const second = await sendPasswordResetAction(formData("user-1", ""));

    expect(first).toEqual({ ok: true });
    expect(second.error).toMatch(/Muitas tentativas/);
    expect(mocks.requestPasswordReset).toHaveBeenCalledTimes(1);
  });
});

describe("deleteMemberAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireAdmin.mockResolvedValue({
      id: "admin-1",
      organizationId: "org-1",
      brandName: "Cântico",
      brandLogoLargeUrl: null,
      brandLogoSmallUrl: null,
    });
    mocks.parsePublicEnv.mockReturnValue({
      NEXT_PUBLIC_APP_URL: "https://app.example.com",
    });
    mocks.sendNoticeEmail.mockResolvedValue(undefined);
  });

  it("impede apagar a própria conta", async () => {
    const db = mockDeleteDb([{ id: "admin-1" }]);

    const result = await deleteMemberAction(formData("admin-1", ""));

    expect(result).toEqual({
      error: "Não é possível remover a sua própria conta.",
    });
    expect(db.delete).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("mostra erro quando o membro não existe", async () => {
    const db = mockDeleteDb([]);

    const result = await deleteMemberAction(formData("missing-user", ""));

    expect(result).toEqual({ error: "Membro não encontrado." });
    expect(db.delete).toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("apaga outro membro e limpa a cache das ecrãs afetadas", async () => {
    const db = mockDeleteDb([{ id: "user-1" }]);

    const result = await deleteMemberAction(formData("user-1", ""));

    expect(result).toEqual({ ok: true });
    expect(db.delete).toHaveBeenCalled();
    expect(mocks.sendNoticeEmail).toHaveBeenCalledWith(
      expect.objectContaining({ to: "ana@igreja.org" }),
    );
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/admin/membros");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/admin/convites");
    expect(mocks.revalidateEventViews).toHaveBeenCalled();
  });
});

describe("anonymizeMemberAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireAdmin.mockResolvedValue({
      id: "admin-1",
      organizationId: "org-1",
    });
  });

  function mockAnonymizeDb(member: { id: string; name: string }[]) {
    const limit = vi.fn().mockResolvedValue(member);
    const selectWhere = vi.fn().mockReturnValue({ limit });
    const innerJoin = vi.fn().mockReturnValue({ where: selectWhere });
    const selectFrom = vi.fn().mockReturnValue({
      where: selectWhere,
      innerJoin,
    });
    const select = vi.fn().mockReturnValue({ from: selectFrom });
    const deleteWhere = vi.fn().mockResolvedValue(undefined);
    const del = vi.fn().mockReturnValue({ where: deleteWhere });
    const updateWhere = vi.fn().mockResolvedValue(undefined);
    const updateSet = vi.fn().mockReturnValue({ where: updateWhere });
    const update = vi.fn().mockReturnValue({ set: updateSet });
    const tx = { delete: del, update };
    const transaction = vi.fn(
      async (callback: (client: typeof tx) => Promise<void>) => {
        await callback(tx);
      },
    );
    mocks.getDb.mockReturnValue({ select, transaction });
    return { del, deleteWhere, update, updateSet, updateWhere, transaction };
  }

  function anonymizeForm(userId: string, confirmation = "ANONIMIZAR") {
    const data = formData(userId, "");
    data.set("confirmation", confirmation);
    return data;
  }

  it("exige confirmação explícita", async () => {
    const db = mockAnonymizeDb([]);
    const result = await anonymizeMemberAction(anonymizeForm("user-1", "sim"));
    expect(result.error).toMatch(/ANONIMIZAR/);
    expect(db.transaction).not.toHaveBeenCalled();
  });

  it("impede anonimizar a própria conta", async () => {
    const db = mockAnonymizeDb([]);
    const result = await anonymizeMemberAction(anonymizeForm("admin-1"));
    expect(result).toEqual({
      error: "Não é possível anonimizar a sua própria conta.",
    });
    expect(db.transaction).not.toHaveBeenCalled();
  });

  it("anonimiza o membro e remove sessões, contas, push e preferências", async () => {
    const db = mockAnonymizeDb([{ id: "user-1", name: "Ana" }]);
    const result = await anonymizeMemberAction(anonymizeForm("user-1"));

    expect(result).toEqual({ ok: true });
    expect(db.del).toHaveBeenCalledTimes(6);
    expect(db.updateSet).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Membro anonimizado",
        email: "anonimizado-user-1@invalid.local",
        role: "user",
      }),
    );
    expect(db.updateWhere).toHaveBeenCalled();
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/admin/membros");
    expect(mocks.revalidateEventViews).toHaveBeenCalled();
  });
});

describe("ministry actions", () => {
  const ministryId = "8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f";

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireAdmin.mockResolvedValue({
      id: "admin-1",
      organizationId: "org-1",
    });
  });

  it("cria uma suborganização ligada à organização ativa", async () => {
    const values = vi.fn().mockResolvedValue(undefined);
    const insert = vi.fn().mockReturnValue({ values });
    mocks.getDb.mockReturnValue({ insert });
    const data = new FormData();
    data.set("name", "Louvor");
    data.set("ministryType", "worship");
    data.set("ministryIcon", "music");

    const result = await createMinistryAction(data);

    expect(result).toEqual({ ok: true });
    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Louvor",
        kind: "suborganization",
        ministryType: "worship",
        ministryIcon: "music",
        parentId: "org-1",
        createdBy: "admin-1",
      }),
    );
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/admin/membros");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/", "layout");
  });

  it("rejeita tipo ou ícone de ministério inválidos", async () => {
    const values = vi.fn().mockResolvedValue(undefined);
    mocks.getDb.mockReturnValue({
      insert: vi.fn().mockReturnValue({ values }),
    });
    const data = new FormData();
    data.set("name", "Louvor");
    data.set("ministryType", "worship");
    data.set("ministryIcon", "inexistente");

    expect((await createMinistryAction(data)).error).toMatch(/ícone válido/);
    expect(values).not.toHaveBeenCalled();
  });

  it("rejeita nome inválido de suborganização", async () => {
    const invalid = new FormData();
    invalid.set("name", "x");
    expect((await createMinistryAction(invalid)).error).toMatch(/curto/);
  });

  it("remove uma suborganização válida e rejeita identificadores inválidos", async () => {
    const returning = vi.fn().mockResolvedValue([{ id: ministryId }]);
    const where = vi.fn().mockReturnValue({ returning });
    const del = vi.fn().mockReturnValue({ where });
    mocks.getDb.mockReturnValue({ delete: del });
    const data = new FormData();
    data.set("ministryId", ministryId);

    expect(await deleteMinistryAction(data)).toEqual({ ok: true });
    expect(del).toHaveBeenCalled();
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/admin/membros");

    const invalid = new FormData();
    invalid.set("ministryId", "nope");
    expect(await deleteMinistryAction(invalid)).toEqual({
      error: "Ministério inválido.",
    });
  });

  it("atribui e remove uma suborganização de um membro", async () => {
    const limit = vi
      .fn()
      .mockResolvedValueOnce([{ id: ministryId }])
      .mockResolvedValueOnce([{ userId: "user-1" }])
      .mockResolvedValueOnce([{ id: ministryId }]);
    const where = vi.fn().mockReturnValue({ limit });
    const from = vi.fn().mockReturnValue({ where });
    const select = vi.fn().mockReturnValue({ from });
    const onConflictDoNothing = vi.fn().mockResolvedValue(undefined);
    const values = vi.fn().mockReturnValue({ onConflictDoNothing });
    const insert = vi.fn().mockReturnValue({ values });
    const deleteWhere = vi.fn().mockResolvedValue(undefined);
    const del = vi.fn().mockReturnValue({ where: deleteWhere });
    mocks.getDb.mockReturnValue({ select, insert, delete: del });
    const data = new FormData();
    data.set("userId", "user-1");
    data.set("ministryId", ministryId);

    expect(await assignMinistryAction(data)).toEqual({ ok: true });
    expect(values).toHaveBeenCalledWith({
      organizationId: ministryId,
      userId: "user-1",
      role: "member",
    });

    expect(await removeMinistryAssignmentAction(data)).toEqual({ ok: true });
    expect(del).toHaveBeenCalled();

    const invalid = new FormData();
    expect(await assignMinistryAction(invalid)).toEqual({
      error: "Dados inválidos.",
    });
  });

  it("permite associar um admin master global sem associação à organização principal", async () => {
    const limit = vi
      .fn()
      .mockResolvedValueOnce([{ id: ministryId }])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ id: "master-1" }]);
    const where = vi.fn().mockReturnValue({ limit });
    const from = vi.fn().mockReturnValue({ where });
    const select = vi.fn().mockReturnValue({ from });
    const onConflictDoNothing = vi.fn().mockResolvedValue(undefined);
    const values = vi.fn().mockReturnValue({ onConflictDoNothing });
    const insert = vi.fn().mockReturnValue({ values });
    mocks.getDb.mockReturnValue({ select, insert });
    const data = new FormData();
    data.set("userId", "master-1");
    data.set("ministryId", ministryId);

    expect(await assignMinistryAction(data)).toEqual({ ok: true });
    expect(values).toHaveBeenCalledWith({
      organizationId: ministryId,
      userId: "master-1",
      role: "member",
    });
  });
});

describe("setUserRoleAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireAdmin.mockResolvedValue({
      id: "admin-1",
      organizationId: "org-1",
    });
  });

  it("mostra erro quando o membro não existe", async () => {
    const db = mockDb({ updated: [] });

    const result = await setUserRoleAction(formData("missing-user", "admin"));

    expect(result).toEqual({ error: "Membro não encontrado." });
    expect(db.update).toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("atualiza o papel e devolve o novo papel", async () => {
    const db = mockDb({ updated: [{ role: "admin" }] });

    const result = await setUserRoleAction(formData("user-1", "admin"));

    expect(result).toEqual({ ok: true, role: "admin" });
    expect(db.update).toHaveBeenCalled();
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/admin/membros");
  });

  it("impede remover o próprio acesso de administrador", async () => {
    const db = mockDb({ updated: [{ role: "member" }] });

    const result = await setUserRoleAction(formData("admin-1", "member"));

    expect(result).toEqual({
      error: "Não é possível remover o seu próprio acesso de administrador.",
    });
    expect(db.update).not.toHaveBeenCalled();
  });

  it("impede remover o último administrador", async () => {
    const db = mockDb({ otherAdmins: [], updated: [] });

    const result = await setUserRoleAction(formData("user-1", "member"));

    expect(result).toEqual({
      error: "É necessário manter pelo menos um administrador.",
    });
    expect(db.update).not.toHaveBeenCalled();
  });
});
