import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireLeader: vi.fn(),
  getDb: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/auth/session", () => ({ requireLeader: mocks.requireLeader }));
vi.mock("@/lib/db", () => ({ getDb: mocks.getDb }));
vi.mock("@/lib/email/brevo", () => ({ sendInviteEmail: vi.fn() }));
vi.mock("@/lib/env", () => ({
  parsePublicEnv: () => ({ NEXT_PUBLIC_APP_URL: "http://localhost:3000" }),
}));
vi.mock("@/lib/security/audit", () => ({
  recordAudit: vi.fn().mockResolvedValue(undefined),
}));

import { createInvitationAction, revokeInvitationAction } from "./actions";

const invitationId = "8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f";

function formData(id: string): FormData {
  const data = new FormData();
  data.set("invitationId", id);
  return data;
}

function mockDeleteDb(deleted: { id: string }[]) {
  const returning = vi.fn().mockResolvedValue(deleted);
  const where = vi.fn().mockReturnValue({ returning });
  const del = vi.fn().mockReturnValue({ where });
  mocks.getDb.mockReturnValue({ delete: del });
  return { delete: del, where, returning };
}

describe("revokeInvitationAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireLeader.mockResolvedValue({
      id: "leader-1",
      role: "leader",
      organizationId: "org-1",
    });
  });

  it("mostra erro quando o convite não existe ou já foi aceito", async () => {
    mockDeleteDb([]);

    const result = await revokeInvitationAction(formData(invitationId));

    expect(result).toEqual({
      error: "Convite não encontrado ou já aceito.",
    });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("revoga o convite pendente e atualiza a lista", async () => {
    const db = mockDeleteDb([{ id: invitationId }]);

    const result = await revokeInvitationAction(formData(invitationId));

    expect(result).toEqual({ ok: true });
    expect(db.delete).toHaveBeenCalled();
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/admin/convites");
  });
});

describe("createInvitationAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireLeader.mockResolvedValue({
      id: "leader-1",
      role: "leader",
      organizationId: "org-1",
    });
  });

  it("impede líderes de convidar administradores", async () => {
    const result = await createInvitationAction({
      email: "admin@igreja.org",
      role: "admin",
    });

    expect(result).toEqual({
      error: "Só administradores podem convidar administradores.",
    });
    expect(mocks.getDb).not.toHaveBeenCalled();
  });
});
