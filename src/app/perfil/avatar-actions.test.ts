import { beforeEach, describe, expect, it, vi } from "vitest";
import { AVATAR_DEFAULTS } from "@/lib/avatar/config";

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  getDb: vi.fn(),
  revalidatePath: vi.fn(),
  consumeRateLimit: vi.fn(),
  recordAudit: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/auth/session", () => ({ requireUser: mocks.requireUser }));
vi.mock("@/lib/db", () => ({ getDb: mocks.getDb }));
vi.mock("@/lib/security/rate-limit", () => ({
  RATE_LIMIT_RULES: { serverAction: { windowMs: 60_000, max: 60 } },
  consumeRateLimit: mocks.consumeRateLimit,
  rateLimitErrorMessage: (seconds: number) =>
    `Muitas tentativas. Tente novamente em ${seconds} segundos.`,
}));
vi.mock("@/lib/security/audit", () => ({ recordAudit: mocks.recordAudit }));

import { updateAvatarAction } from "./avatar-actions";

function mockUpsertDb() {
  const onConflictDoUpdate = vi.fn().mockResolvedValue(undefined);
  const values = vi.fn().mockReturnValue({ onConflictDoUpdate });
  const insert = vi.fn().mockReturnValue({ values });
  mocks.getDb.mockReturnValue({ insert });
  return { insert, values, onConflictDoUpdate };
}

describe("updateAvatarAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireUser.mockResolvedValue({
      id: "user-1",
      organizationId: "org-1",
    });
    mocks.consumeRateLimit.mockResolvedValue({
      allowed: true,
      retryAfterSeconds: null,
    });
    mocks.recordAudit.mockResolvedValue(undefined);
  });

  it("guarda a configuração validada e atualiza as vistas afetadas", async () => {
    const db = mockUpsertDb();
    const config = {
      ...AVATAR_DEFAULTS,
      hair: "curly",
      instrument: "bass",
      instrumentColor: "teal",
    };

    const result = await updateAvatarAction(config);

    expect(result).toEqual({
      ok: true,
      config,
      success: "Avatar atualizado.",
    });
    expect(db.values).toHaveBeenCalledWith({ userId: "user-1", config });
    expect(db.onConflictDoUpdate).toHaveBeenCalledWith({
      target: expect.anything(),
      set: { config, updatedAt: expect.any(Date) },
    });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/", "layout");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/perfil");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/perfil/avatar");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/membros", "layout");
    expect(mocks.recordAudit).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "profile.avatar.update",
        entityId: "user-1",
      }),
    );
  });

  it("rejeita opções desconhecidas sem escrever na base de dados", async () => {
    const db = mockUpsertDb();

    const result = await updateAvatarAction({
      ...AVATAR_DEFAULTS,
      accessory: "jato",
    });

    expect(result).toEqual({
      error: "Uma das opções do avatar não é válida.",
    });
    expect(db.insert).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("aplica o rate limit antes de guardar", async () => {
    const db = mockUpsertDb();
    mocks.consumeRateLimit.mockResolvedValue({
      allowed: false,
      retryAfterSeconds: 30,
    });

    const result = await updateAvatarAction(AVATAR_DEFAULTS);

    expect(result).toEqual({
      error: "Muitas tentativas. Tente novamente em 30 segundos.",
    });
    expect(db.insert).not.toHaveBeenCalled();
  });
});
