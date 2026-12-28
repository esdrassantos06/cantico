import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  getDb: vi.fn(),
  revalidatePath: vi.fn(),
  revalidateEventViews: vi.fn(),
  requestPasswordReset: vi.fn(),
  parseServerEnv: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/auth/session", () => ({ requireAdmin: mocks.requireAdmin }));
vi.mock("@/lib/auth/server", () => ({
  getAuth: () => ({ api: { requestPasswordReset: mocks.requestPasswordReset } }),
}));
vi.mock("@/lib/db", () => ({ getDb: mocks.getDb }));
vi.mock("@/lib/cache", () => ({
  revalidateEventViews: mocks.revalidateEventViews,
}));
vi.mock("@/lib/env", () => ({ parseServerEnv: mocks.parseServerEnv }));

import { resetRateLimits } from "@/lib/security/rate-limit";
import {
  deleteMemberAction,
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

function mockDeleteDb(deleted: { id: string }[]) {
  const returning = vi.fn().mockResolvedValue(deleted);
  const where = vi.fn().mockReturnValue({ returning });
  const del = vi.fn().mockReturnValue({ where });
  mocks.getDb.mockReturnValue({ delete: del });
  return { delete: del, where, returning };
}

function mockFindMemberDb(member: { email: string }[]) {
  const limit = vi.fn().mockResolvedValue(member);
  const where = vi.fn().mockReturnValue({ limit });
  const from = vi.fn().mockReturnValue({ where });
  const select = vi.fn().mockReturnValue({ from });
  mocks.getDb.mockReturnValue({ select });
  return { select, from, where, limit };
}

describe("sendPasswordResetAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetRateLimits();
    mocks.requireAdmin.mockResolvedValue({ id: "admin-1" });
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
      error: "Não foi possível enviar o email de recuperação de senha.",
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
    mocks.requireAdmin.mockResolvedValue({ id: "admin-1" });
  });

  it("impede apagar a própria conta", async () => {
    const db = mockDeleteDb([{ id: "admin-1" }]);

    const result = await deleteMemberAction(formData("admin-1", ""));

    expect(result).toEqual({
      error: "Não é possível apagar a sua própria conta.",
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

  it("apaga outro membro e limpa a cache das telas afetadas", async () => {
    const db = mockDeleteDb([{ id: "user-1" }]);

    const result = await deleteMemberAction(formData("user-1", ""));

    expect(result).toEqual({ ok: true });
    expect(db.delete).toHaveBeenCalled();
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/admin/membros");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/admin/convites");
    expect(mocks.revalidateEventViews).toHaveBeenCalled();
  });
});

describe("setUserRoleAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireAdmin.mockResolvedValue({ id: "admin-1" });
  });

  it("mostra erro quando o membro não existe", async () => {
    const db = mockDb({ updated: [] });

    const result = await setUserRoleAction(
      formData("missing-user", "admin"),
    );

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
    const db = mockDb({ updated: [{ role: "user" }] });

    const result = await setUserRoleAction(formData("admin-1", "user"));

    expect(result).toEqual({
      error: "Não é possível remover o seu próprio acesso de administrador.",
    });
    expect(db.update).not.toHaveBeenCalled();
  });

  it("impede remover o último administrador", async () => {
    const db = mockDb({ otherAdmins: [], updated: [] });

    const result = await setUserRoleAction(formData("user-1", "user"));

    expect(result).toEqual({
      error: "É necessário manter pelo menos um administrador.",
    });
    expect(db.update).not.toHaveBeenCalled();
  });
});
