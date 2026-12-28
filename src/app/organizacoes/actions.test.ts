import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  getCurrentUser: vi.fn(),
  getUserOrganizations: vi.fn(),
  cookies: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("next/headers", () => ({ cookies: mocks.cookies }));
vi.mock("@/lib/auth/session", () => ({
  requireUser: mocks.requireUser,
  getCurrentUser: mocks.getCurrentUser,
}));
vi.mock("@/lib/organizations/context", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("@/lib/organizations/context")>();
  return {
    ...original,
    getUserOrganizations: mocks.getUserOrganizations,
  };
});
vi.mock("@/lib/db", () => ({ getDb: vi.fn() }));
vi.mock("@/lib/security/audit", () => ({ recordAudit: vi.fn() }));

import { setActiveOrganizationAction } from "./actions";

const rootId = "00000000-0000-0000-0000-000000000001";

describe("setActiveOrganizationAction", () => {
  const set = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireUser.mockResolvedValue({ id: "user-1" });
    mocks.cookies.mockResolvedValue({ set });
    mocks.getUserOrganizations.mockResolvedValue([
      {
        id: rootId,
        name: "Organização principal",
        kind: "church",
        role: "admin",
        parentId: null,
        rootOrganizationId: rootId,
        enabledModules: ["home"],
        inherited: false,
      },
    ]);
  });

  it("aceita o id fixo da organização principal", async () => {
    const result = await setActiveOrganizationAction(rootId);
    expect(result).toEqual({ ok: true });
    expect(set).toHaveBeenCalledWith(
      "cantico_org",
      rootId,
      expect.any(Object),
    );
  });

  it("rejeita organização onde o utilizador não é membro", async () => {
    const result = await setActiveOrganizationAction(
      "123e4567-e89b-42d3-a456-426614174000",
    );
    expect(result).toEqual({ error: "Não pertence a esta organização." });
  });
});
