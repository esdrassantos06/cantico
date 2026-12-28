import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  requireLeader: vi.fn(),
  requireUser: vi.fn(),
  getDb: vi.fn(),
  revalidatePath: vi.fn(),
  recordAudit: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/auth/session", () => ({
  requireAdmin: mocks.requireAdmin,
  requireLeader: mocks.requireLeader,
  requireUser: mocks.requireUser,
}));
vi.mock("@/lib/db", () => ({ getDb: mocks.getDb }));
vi.mock("@/lib/security/audit", () => ({ recordAudit: mocks.recordAudit }));
vi.mock("@/lib/security/rate-limit", () => ({
  RATE_LIMIT_RULES: { serverAction: {} },
  consumeRateLimit: vi.fn().mockResolvedValue({ allowed: true }),
  rateLimitErrorMessage: vi.fn(() => "Limite atingido."),
}));

import {
  clearSongSuggestionsAction,
  deleteSongSuggestionAction,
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
    mocks.requireLeader.mockResolvedValue({
      id: "leader-1",
      organizationId: "org-1",
    });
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
});

describe("clearSongSuggestionsAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireLeader.mockResolvedValue({
      id: "leader-1",
      organizationId: "org-1",
    });
  });

  it("limpa todas as sugestões da organização e registra auditoria", async () => {
    mockDeleteDb([{ id: suggestionId }, { id: "2b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f" }]);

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
