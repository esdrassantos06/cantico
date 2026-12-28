import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  getDb: vi.fn(),
  revalidatePath: vi.fn(),
  recordAudit: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/auth/session", () => ({ requireAdmin: mocks.requireAdmin }));
vi.mock("@/lib/db", () => ({ getDb: mocks.getDb }));
vi.mock("@/lib/security/audit", () => ({ recordAudit: mocks.recordAudit }));
vi.mock("@/lib/storage/object-storage", () => ({
  deletePublicObjectByUrl: vi.fn(),
  isObjectStorageConfigured: vi.fn(() => false),
  uploadPublicObject: vi.fn(),
}));

import { updateOrganizationLogoInvertAction } from "./identity-actions";

function mockUpdateDb() {
  const where = vi.fn().mockResolvedValue(undefined);
  const set = vi.fn().mockReturnValue({ where });
  const update = vi.fn().mockReturnValue({ set });
  mocks.getDb.mockReturnValue({ update });
  return { update, set, where };
}

describe("updateOrganizationLogoInvertAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireAdmin.mockResolvedValue({
      id: "admin-1",
      organizationId: "org-1",
    });
    mocks.recordAudit.mockResolvedValue(undefined);
  });

  it("guarda o tema escolhido, audita e revalida a aplicação", async () => {
    const db = mockUpdateDb();

    const result = await updateOrganizationLogoInvertAction({ theme: "dark" });

    expect(result).toEqual({ ok: true });
    expect(db.set).toHaveBeenCalledWith(
      expect.objectContaining({ logoInvertTheme: "dark" }),
    );
    expect(mocks.recordAudit).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "organization.logo_invert.update",
        metadata: { theme: "dark" },
      }),
    );
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/", "layout");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/admin/configuracoes");
  });

  it("rejeita temas desconhecidos sem escrever", async () => {
    const db = mockUpdateDb();

    const result = await updateOrganizationLogoInvertAction({
      theme: "sempre",
    });

    expect(result).toEqual({
      error: "Escolha um tema válido para inverter a logo.",
    });
    expect(db.update).not.toHaveBeenCalled();
  });
});
