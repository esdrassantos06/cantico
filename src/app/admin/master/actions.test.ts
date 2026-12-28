import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireMaster: vi.fn(),
  getDb: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/auth/session", () => ({ requireMaster: mocks.requireMaster }));
vi.mock("@/lib/db", () => ({ getDb: mocks.getDb }));
vi.mock("@/lib/security/audit", () => ({
  recordAudit: vi.fn().mockResolvedValue(undefined),
}));

import { resetRateLimits } from "@/lib/security/rate-limit";
import { setMasterOrganizationVisibilityAction } from "./actions";

const organizationId = "8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f";

function mockDb({ organizationRows = [{ id: organizationId }] } = {}) {
  const limit = vi.fn().mockResolvedValue(organizationRows);
  const where = vi.fn().mockReturnValue({ limit });
  const from = vi.fn().mockReturnValue({ where });
  const select = vi.fn().mockReturnValue({ from });
  const onConflictDoNothing = vi.fn().mockResolvedValue(undefined);
  const values = vi.fn().mockReturnValue({ onConflictDoNothing });
  const insert = vi.fn().mockReturnValue({ values });
  const deleteWhere = vi.fn().mockResolvedValue(undefined);
  const del = vi.fn().mockReturnValue({ where: deleteWhere });
  mocks.getDb.mockReturnValue({ select, insert, delete: del });
  return { select, insert, values, del, deleteWhere };
}

describe("setMasterOrganizationVisibilityAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetRateLimits();
    mocks.requireMaster.mockResolvedValue({
      id: "master-1",
      organizationId: "org-1",
    });
  });

  it("mostra o admin master como membro ao criar a associação na organização", async () => {
    const db = mockDb();

    const result = await setMasterOrganizationVisibilityAction({
      organizationId,
      visible: true,
    });

    expect(result).toEqual({ ok: true, visible: true });
    expect(db.insert).toHaveBeenCalled();
    expect(db.values).toHaveBeenCalledWith({
      organizationId,
      userId: "master-1",
      role: "admin",
    });
    expect(db.del).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/admin/master");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/admin/membros");
  });

  it("oculta o admin master removendo a associação à organização", async () => {
    const db = mockDb();

    const result = await setMasterOrganizationVisibilityAction({
      organizationId,
      visible: false,
    });

    expect(result).toEqual({ ok: true, visible: false });
    expect(db.del).toHaveBeenCalled();
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("rejeita dados inválidos e organizações que não sejam principais", async () => {
    mockDb();

    expect(
      await setMasterOrganizationVisibilityAction({
        organizationId: "nope",
        visible: true,
      }),
    ).toEqual({ error: "Dados inválidos." });

    mockDb({ organizationRows: [] });
    expect(
      await setMasterOrganizationVisibilityAction({
        organizationId,
        visible: true,
      }),
    ).toEqual({ error: "Organização principal não encontrada." });
  });
});
