import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  getDb: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("next/headers", () => ({
  headers: vi.fn().mockResolvedValue(new Headers()),
}));
vi.mock("@/lib/auth/session", () => ({ requireUser: mocks.requireUser }));
vi.mock("@/lib/db", () => ({ getDb: mocks.getDb }));

import {
  clearAllNotificationsAction,
  deleteNotificationAction,
  markAllNotificationsUnreadAction,
  markNotificationUnreadAction,
} from "./actions";

const notificationId = "8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f";

function mockDb() {
  const updateWhere = vi.fn().mockResolvedValue(undefined);
  const updateSet = vi.fn().mockReturnValue({ where: updateWhere });
  const update = vi.fn().mockReturnValue({ set: updateSet });
  const deleteWhere = vi.fn().mockResolvedValue(undefined);
  const remove = vi.fn().mockReturnValue({ where: deleteWhere });
  mocks.getDb.mockReturnValue({ update, delete: remove });
  return { update, updateSet, updateWhere, remove, deleteWhere };
}

describe("ações da central de notificações", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireUser.mockResolvedValue({ id: "user-1" });
  });

  it("desmarca uma notificação como Não lida", async () => {
    const db = mockDb();

    const result = await markNotificationUnreadAction(notificationId);

    expect(result).toEqual({ ok: true });
    expect(db.updateSet).toHaveBeenCalledWith(
      expect.objectContaining({ readAt: null }),
    );
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/notificacoes");
  });

  it("desmarca todas as notificações como não lidas", async () => {
    const db = mockDb();

    const result = await markAllNotificationsUnreadAction();

    expect(result).toEqual({ ok: true });
    expect(db.updateSet).toHaveBeenCalledWith(
      expect.objectContaining({ readAt: null }),
    );
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/notificacoes");
  });

  it("apaga uma notificação individual do utilizador", async () => {
    const db = mockDb();

    const result = await deleteNotificationAction(notificationId);

    expect(result).toEqual({ ok: true });
    expect(db.remove).toHaveBeenCalled();
    expect(db.deleteWhere).toHaveBeenCalled();
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/notificacoes");
  });

  it("limpa todas as notificações recebidas do utilizador", async () => {
    const db = mockDb();

    const result = await clearAllNotificationsAction();

    expect(result).toEqual({ ok: true });
    expect(db.remove).toHaveBeenCalled();
    expect(db.deleteWhere).toHaveBeenCalled();
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/notificacoes");
  });

  it("rejeita identificadores inválidos sem tocar na base de dados", async () => {
    const db = mockDb();

    expect(await deleteNotificationAction("inválido")).toEqual({
      error: "Notificação inválida.",
    });
    expect(db.remove).not.toHaveBeenCalled();
  });
});
