import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  getDb: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/auth/session", () => ({ requireAdmin: mocks.requireAdmin }));
vi.mock("@/lib/db", () => ({ getDb: mocks.getDb }));

import { setUserRoleAction } from "./actions";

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
