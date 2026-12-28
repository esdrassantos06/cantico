import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  requireUser: vi.fn(),
  getDb: vi.fn(),
  revalidatePath: vi.fn(),
  invalidateOfficialSongsCache: vi.fn(),
  invalidateExternalSongsCache: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/auth/session", () => ({
  requireAdmin: mocks.requireAdmin,
  requireUser: mocks.requireUser,
}));
vi.mock("@/lib/db", () => ({ getDb: mocks.getDb }));
vi.mock("@/lib/cache", () => ({
  invalidateOfficialSongsCache: mocks.invalidateOfficialSongsCache,
  invalidateExternalSongsCache: mocks.invalidateExternalSongsCache,
}));

import { createSongAction, updateVersionAction } from "./actions";

const songId = "8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f";
const versionId = "1b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f";
const otherVersionId = "2b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f";

function versionInput(overrides: Record<string, unknown> = {}) {
  return {
    songId,
    versionId,
    label: "  Ao vivo  ",
    performer: "  Banda  ",
    url: "  https://youtu.be/new  ",
    ...overrides,
  };
}

function mockDb({
  songRows = [{ id: songId, bank: "official" }],
  versionRows = [{ id: versionId }],
  duplicateRows = [],
}: {
  songRows?: { id: string; bank: string }[];
  versionRows?: { id: string }[];
  duplicateRows?: { id: string }[];
} = {}) {
  const limit = vi
    .fn()
    .mockResolvedValueOnce(songRows)
    .mockResolvedValueOnce(versionRows)
    .mockResolvedValueOnce(duplicateRows);
  const where = vi.fn().mockReturnValue({ limit });
  const from = vi.fn().mockReturnValue({ where });
  const select = vi.fn().mockReturnValue({ from });
  const updateWhere = vi.fn().mockResolvedValue(undefined);
  const updateSet = vi.fn().mockReturnValue({ where: updateWhere });
  const update = vi.fn().mockReturnValue({ set: updateSet });
  mocks.getDb.mockReturnValue({ select, update });
  return { select, limit, update, updateSet, updateWhere };
}

function mockCreateDb() {
  const songValues = vi
    .fn()
    .mockReturnValue({
      returning: vi.fn().mockResolvedValue([{ id: songId }]),
    });
  const versionValues = vi.fn().mockResolvedValue(undefined);
  const insert = vi
    .fn()
    .mockReturnValueOnce({ values: songValues })
    .mockReturnValueOnce({ values: versionValues });
  const transaction = vi.fn(
    async (callback: (tx: { insert: typeof insert }) => Promise<void>) => {
      await callback({ insert });
    },
  );
  mocks.getDb.mockReturnValue({ transaction });
  return { songValues, versionValues };
}

describe("createSongAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireAdmin.mockResolvedValue({ id: "admin-1" });
  });

  it("guarda a cifra verificada ao criar a música", async () => {
    const db = mockCreateDb();

    await createSongAction({
      bank: "official",
      title: "A Casa É Sua",
      mainArtist: "Casa Worship",
      originalKey: "G",
      bpm: "72",
      chordsUrl: "https://www.cifraclub.com.br/casa-worship/a-casa-e-sua/",
      chordsVerified: true,
      versionUrl: "https://youtube.com/watch?v=1",
    });

    expect(db.songValues).toHaveBeenCalledWith(
      expect.objectContaining({ chordsVerified: true }),
    );
  });

  it("assume cifra não verificada quando não assinalada", async () => {
    const db = mockCreateDb();

    await createSongAction({
      bank: "official",
      title: "A Casa É Sua",
      mainArtist: "Casa Worship",
      versionUrl: "https://youtube.com/watch?v=1",
    });

    expect(db.songValues).toHaveBeenCalledWith(
      expect.objectContaining({ chordsVerified: false }),
    );
  });
});

describe("updateVersionAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireAdmin.mockResolvedValue({ id: "admin-1" });
  });

  it("mostra erro quando a versão não existe", async () => {
    const db = mockDb({ versionRows: [] });

    const result = await updateVersionAction(versionInput());

    expect(result).toEqual({ error: "Versão não encontrada." });
    expect(db.update).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("impede URL duplicada na mesma música", async () => {
    const db = mockDb({ duplicateRows: [{ id: otherVersionId }] });

    const result = await updateVersionAction(versionInput());

    expect(result).toEqual({
      error: "Esta versão já está cadastrada para esta música.",
    });
    expect(db.update).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("atualiza a versão e limpa a cache", async () => {
    const db = mockDb();

    const result = await updateVersionAction(versionInput());

    expect(result).toEqual({ success: "Versão atualizada." });
    expect(db.updateSet).toHaveBeenCalledWith({
      label: "Ao vivo",
      performer: "Banda",
      url: "https://youtu.be/new",
    });
    expect(db.updateWhere).toHaveBeenCalled();
    expect(mocks.invalidateOfficialSongsCache).toHaveBeenCalledWith(songId);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/repertorio");
    expect(mocks.revalidatePath).toHaveBeenCalledWith(
      `/repertorio/${songId}`,
    );
  });

  it("guarda label e performer vazios como nulos", async () => {
    const db = mockDb();

    await updateVersionAction(
      versionInput({ label: "   ", performer: "" }),
    );

    expect(db.updateSet).toHaveBeenCalledWith({
      label: null,
      performer: null,
      url: "https://youtu.be/new",
    });
  });
});
