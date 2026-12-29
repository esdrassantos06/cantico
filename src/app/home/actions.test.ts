import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  requireLeader: vi.fn(),
  requireUser: vi.fn(),
  canManageOrganization: vi.fn(),
  getDb: vi.fn(),
  revalidatePath: vi.fn(),
  recordAudit: vi.fn(),
  saveGivingOptions: vi.fn(),
  saveHomeNotice: vi.fn(),
  notifySongSuggestionCreated: vi.fn(),
  notifySongSuggestionRemoved: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/auth/session", () => ({
  requireAdmin: mocks.requireAdmin,
  requireLeader: mocks.requireLeader,
  requireUser: mocks.requireUser,
  canManageOrganization: mocks.canManageOrganization,
}));
vi.mock("@/lib/db", () => ({ getDb: mocks.getDb }));
vi.mock("@/lib/security/audit", () => ({ recordAudit: mocks.recordAudit }));
vi.mock("@/lib/notifications/service", () => ({
  notifySongSuggestionCreated: mocks.notifySongSuggestionCreated,
  notifySongSuggestionRemoved: mocks.notifySongSuggestionRemoved,
}));
vi.mock("@/lib/home/settings", () => ({
  saveGivingOptions: mocks.saveGivingOptions,
  saveHomeNotice: mocks.saveHomeNotice,
}));
vi.mock("@/lib/security/rate-limit", () => ({
  RATE_LIMIT_RULES: { serverAction: {} },
  consumeRateLimit: vi.fn().mockResolvedValue({ allowed: true }),
  rateLimitErrorMessage: vi.fn(() => "Limite atingido."),
}));

import {
  clearSongSuggestionsAction,
  deleteSongSuggestionAction,
  submitSongSuggestionAction,
  updateGivingOptionsAction,
} from "./actions";

const suggestionId = "8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f";

function mockDeleteDb(deleted: { id: string }[]) {
  const returning = vi.fn().mockResolvedValue(deleted);
  const where = vi.fn().mockReturnValue({ returning });
  const del = vi.fn().mockReturnValue({ where });
  mocks.getDb.mockReturnValue({ delete: del });
  return { del, where, returning };
}

describe("deleteSongSuggestionAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireUser.mockResolvedValue({
      id: "leader-1",
      organizationId: "org-1",
      isSuborganization: true,
      ministryType: "worship",
      organizationName: "Louvor",
    });
    mocks.canManageOrganization.mockReturnValue(true);
  });

  it("apaga uma sugestão da organização e revalida a home", async () => {
    const db = mockDeleteDb([{ id: suggestionId }]);

    const result = await deleteSongSuggestionAction({ suggestionId });

    expect(result).toEqual({ ok: true });
    expect(db.where).toHaveBeenCalled();
    expect(mocks.recordAudit).toHaveBeenCalledWith(
      expect.objectContaining({ action: "home.suggestion.delete" }),
    );
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/");
  });

  it("devolve erro quando a sugestão não existe", async () => {
    mockDeleteDb([]);

    const result = await deleteSongSuggestionAction({ suggestionId });

    expect(result).toEqual({ error: "Sugestão não encontrada." });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("rejeita identificadores inválidos", async () => {
    const result = await deleteSongSuggestionAction({ suggestionId: "x" });

    expect(result).toEqual({ error: "Sugestão inválida." });
    expect(mocks.getDb).not.toHaveBeenCalled();
  });

  it("permite ao autor apagar a própria sugestão sem gerir as restantes", async () => {
    mocks.requireUser.mockResolvedValue({
      id: "member-1",
      organizationId: "org-1",
      isSuborganization: true,
      ministryType: "worship",
      organizationName: "Louvor",
    });
    mocks.canManageOrganization.mockReturnValue(false);
    const db = mockDeleteDb([{ id: suggestionId }]);

    const result = await deleteSongSuggestionAction({ suggestionId });

    expect(result).toEqual({ ok: true });
    expect(db.where).toHaveBeenCalled();
  });

  it("bloqueia a gestão fora do contexto do ministério de Louvor", async () => {
    mocks.requireUser.mockResolvedValue({
      id: "leader-1",
      organizationId: "org-1",
      isSuborganization: true,
      ministryType: "diaconate",
      organizationName: "Diaconia",
    });

    const result = await deleteSongSuggestionAction({ suggestionId });

    expect(result.error).toMatch(/ministério de Louvor/);
    expect(mocks.getDb).not.toHaveBeenCalled();
  });
});

describe("clearSongSuggestionsAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireLeader.mockResolvedValue({
      id: "leader-1",
      organizationId: "org-1",
      isSuborganization: true,
      ministryType: "worship",
      organizationName: "Louvor",
    });
  });

  it("limpa todas as sugestões da organização e registra auditoria", async () => {
    mockDeleteDb([
      { id: suggestionId },
      { id: "2b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f" },
    ]);

    const result = await clearSongSuggestionsAction();

    expect(result).toEqual({ ok: true });
    expect(mocks.recordAudit).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "home.suggestion.clear",
        metadata: { removed: 2 },
      }),
    );
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/");
  });
});

describe("submitSongSuggestionAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireUser.mockResolvedValue({
      id: "member-1",
      organizationId: "org-1",
      isSuborganization: true,
      ministryType: "worship",
      organizationName: "Louvor",
    });
  });

  it("aceita sugestões dentro do ministério de Louvor", async () => {
    const values = vi.fn().mockResolvedValue(undefined);
    const insert = vi.fn().mockReturnValue({ values });
    mocks.getDb.mockReturnValue({ insert });
    const form = new FormData();
    form.set("title", "Grande é o Senhor");
    form.set("artist", "Casa Worship");

    const result = await submitSongSuggestionAction(form);

    expect(result).toEqual({ ok: true });
    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({
        organizationId: "org-1",
        userId: "member-1",
        title: "Grande é o Senhor",
      }),
    );
    expect(mocks.notifySongSuggestionCreated).toHaveBeenCalledWith({
      organizationId: "org-1",
      actorUserId: "member-1",
    });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/");
  });

  it("bloqueia sugestões na organização principal ou noutras suborganizações", async () => {
    mocks.requireUser.mockResolvedValue({
      id: "member-1",
      organizationId: "org-1",
      isSuborganization: false,
      ministryType: "none",
      organizationName: "Igreja Central",
    });
    const form = new FormData();
    form.set("title", "Grande é o Senhor");

    const result = await submitSongSuggestionAction(form);

    expect(result.error).toMatch(/ministério de Louvor/);
    expect(mocks.getDb).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });
});

describe("updateGivingOptionsAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireAdmin.mockResolvedValue({
      id: "admin-1",
      organizationId: "org-1",
    });
    mocks.saveGivingOptions.mockResolvedValue(undefined);
  });

  it("exige dados em todas as opções", async () => {
    const result = await updateGivingOptionsAction({
      options: [{ method: "MB Way", details: "  " }],
    });

    expect(result.error).toMatch(/dados do método/i);
    expect(mocks.saveGivingOptions).not.toHaveBeenCalled();
  });

  it("guarda opções completas e revalida a home", async () => {
    const result = await updateGivingOptionsAction({
      options: [{ method: "MB Way", details: "912 345 678" }],
    });

    expect(result).toEqual({ ok: true });
    expect(mocks.saveGivingOptions).toHaveBeenCalledWith("org-1", [
      { method: "MB Way", details: "912 345 678" },
    ]);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/");
  });
});
