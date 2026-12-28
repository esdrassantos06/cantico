import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getDb: vi.fn(),
  hashPassword: vi.fn(),
  headers: vi.fn(),
  cookies: vi.fn(),
  signInEmail: vi.fn(),
}));

vi.mock("better-auth/crypto", () => ({
  hashPassword: mocks.hashPassword,
}));
vi.mock("next/headers", () => ({
  headers: mocks.headers,
  cookies: mocks.cookies,
}));
vi.mock("@/lib/auth/server", () => ({
  getAuth: () => ({ api: { signInEmail: mocks.signInEmail } }),
}));
vi.mock("@/lib/db", () => ({ getDb: mocks.getDb }));

import { acceptInviteAction } from "./actions";

const inviteId = "8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f";
const future = new Date(Date.now() + 60 * 60 * 1000);

function mockDb({
  invite = [
    {
      id: inviteId,
      token: "convite-valido",
      organizationId: "00000000-0000-0000-0000-000000000001",
      email: "ana@igreja.org",
      role: "user",
      acceptedAt: null,
      expiresAt: future,
    },
  ],
  existing = [] as { id: string }[],
  claimed = [{ id: inviteId }],
} = {}) {
  const limit = vi
    .fn()
    .mockResolvedValueOnce(invite)
    .mockResolvedValueOnce(existing);
  const where = vi.fn().mockReturnValue({ limit });
  const from = vi.fn().mockReturnValue({ where });
  const select = vi.fn().mockReturnValue({ from });

  const returning = vi.fn().mockResolvedValue(claimed);
  const updateWhere = vi.fn().mockReturnValue({ returning });
  const updateSet = vi.fn().mockReturnValue({ where: updateWhere });
  const update = vi.fn().mockReturnValue({ set: updateSet });
  const insertValues = vi.fn().mockResolvedValue(undefined);
  const insert = vi.fn().mockReturnValue({ values: insertValues });
  const transaction = vi.fn(
    async (
      callback: (tx: {
        update: typeof update;
        insert: typeof insert;
      }) => Promise<void>,
    ) => {
      await callback({ update, insert });
    },
  );

  mocks.getDb.mockReturnValue({ select, transaction });
  return { insert, insertValues, transaction, updateSet };
}

describe("acceptInviteAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.hashPassword.mockResolvedValue("hash");
    mocks.headers.mockResolvedValue(new Headers());
    mocks.cookies.mockResolvedValue({ set: vi.fn() });
    mocks.signInEmail.mockResolvedValue(undefined);
  });

  it("cria a conta e devolve sucesso em vez de redirecionar", async () => {
    const db = mockDb();

    const result = await acceptInviteAction({
      token: "convite-valido",
      name: "Ana Silva",
      password: "palavra-passe-segura",
    });

    expect(result).toEqual({
      success: "Conta criada. Bem-vindo ao Cântico.",
    });
    expect(db.transaction).toHaveBeenCalled();
    expect(db.insert).toHaveBeenCalledTimes(3);
    expect(mocks.signInEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        body: expect.objectContaining({ email: "ana@igreja.org" }),
      }),
    );
  });

  it("rejeita convite inválido ou expirado", async () => {
    mockDb({ invite: [] });

    const result = await acceptInviteAction({
      token: "convite-invalido",
      name: "Ana Silva",
      password: "palavra-passe-segura",
    });

    expect(result).toEqual({ error: "Convite inválido ou expirado." });
  });

  it("impede criar conta para um email já existente", async () => {
    mockDb({ existing: [{ id: "user-1" }] });

    const result = await acceptInviteAction({
      token: "convite-valido",
      name: "Ana Silva",
      password: "palavra-passe-segura",
    });

    expect(result).toEqual({ error: "Já existe uma conta para este email." });
  });

  it("devolve erro quando não consegue iniciar sessão", async () => {
    mockDb();
    mocks.signInEmail.mockRejectedValue(new Error("down"));

    const result = await acceptInviteAction({
      token: "convite-valido",
      name: "Ana Silva",
      password: "palavra-passe-segura",
    });

    expect(result).toEqual({
      error: "Conta criada, mas não foi possível entrar. Tente fazer login.",
    });
  });
});
