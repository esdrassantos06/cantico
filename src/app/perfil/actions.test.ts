import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  getDb: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/auth/session", () => ({ requireUser: mocks.requireUser }));
vi.mock("@/lib/db", () => ({ getDb: mocks.getDb }));

import { updateProfileBioAction } from "./actions";

function mockUpdateDb() {
  const where = vi.fn().mockResolvedValue(undefined);
  const set = vi.fn().mockReturnValue({ where });
  const update = vi.fn().mockReturnValue({ set });
  mocks.getDb.mockReturnValue({ update });
  return { update, set, where };
}

describe("updateProfileBioAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireUser.mockResolvedValue({
      id: "user-1",
      organizationId: "org-1",
    });
  });

  it("guarda uma descrição com até 100 caracteres", async () => {
    const db = mockUpdateDb();

    const result = await updateProfileBioAction({
      bio: "  Guitarrista e vocalista.  ",
    });

    expect(result).toEqual({
      ok: true,
      bio: "Guitarrista e vocalista.",
      success: "Descrição atualizada.",
    });
    expect(db.set).toHaveBeenCalledWith({ bio: "Guitarrista e vocalista." });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/perfil");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/membros", "layout");
  });

  it("limpa a descrição quando fica vazia", async () => {
    const db = mockUpdateDb();

    const result = await updateProfileBioAction({ bio: "   " });

    expect(result).toMatchObject({ ok: true, bio: null });
    expect(db.set).toHaveBeenCalledWith({ bio: null });
  });

  it("rejeita descrições com mais de 100 caracteres", async () => {
    const db = mockUpdateDb();

    const result = await updateProfileBioAction({ bio: "a".repeat(101) });

    expect(result).toEqual({
      error: "A descrição pode ter no máximo 100 caracteres.",
    });
    expect(db.update).not.toHaveBeenCalled();
  });
});
