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

import {
  updateOrganizationBrandNameVisibilityAction,
  updateOrganizationLogoInvertAction,
} from "./identity-actions";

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

    const result = await updateOrganizationLogoInvertAction({
      asset: "logo-small",
      theme: "dark",
    });

    expect(result).toEqual({ ok: true });
    expect(db.set).toHaveBeenCalledWith(
      expect.objectContaining({ logoSmallInvertTheme: "dark" }),
    );
    expect(mocks.recordAudit).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "organization.logo-small_invert.update",
        metadata: { asset: "logo-small", theme: "dark" },
      }),
    );
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/", "layout");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/admin/configuracoes");
  });

  it("guarda a inversão da logo grande separada da pequena", async () => {
    const db = mockUpdateDb();

    const result = await updateOrganizationLogoInvertAction({
      asset: "logo-large",
      theme: "light",
    });

    expect(result).toEqual({ ok: true });
    expect(db.set).toHaveBeenCalledWith(
      expect.objectContaining({ logoLargeInvertTheme: "light" }),
    );
    expect(db.set).not.toHaveBeenCalledWith(
      expect.objectContaining({ logoSmallInvertTheme: "light" }),
    );
  });

  it("rejeita temas desconhecidos sem escrever", async () => {
    const db = mockUpdateDb();

    const result = await updateOrganizationLogoInvertAction({
      asset: "logo-large",
      theme: "sempre",
    });

    expect(result).toEqual({
      error: "Escolha um tema válido para inverter a logo.",
    });
    expect(db.update).not.toHaveBeenCalled();
  });
});

describe("updateOrganizationBrandNameVisibilityAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireAdmin.mockResolvedValue({
      id: "admin-1",
      organizationId: "org-1",
    });
    mocks.recordAudit.mockResolvedValue(undefined);
  });

  it("oculta o nome no cabeçalho e revalida a aplicação", async () => {
    const db = mockUpdateDb();

    const result = await updateOrganizationBrandNameVisibilityAction({
      hidden: true,
    });

    expect(result).toEqual({ ok: true });
    expect(db.set).toHaveBeenCalledWith(
      expect.objectContaining({ hideBrandName: true }),
    );
    expect(mocks.recordAudit).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "organization.brand_name_visibility.update",
        metadata: { hidden: true },
      }),
    );
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/", "layout");
  });

  it("rejeita valores inválidos sem escrever", async () => {
    const db = mockUpdateDb();

    const result = await updateOrganizationBrandNameVisibilityAction({
      hidden: "sim",
    });

    expect(result.error).toMatch(/nome deve aparecer/);
    expect(db.update).not.toHaveBeenCalled();
  });
});
