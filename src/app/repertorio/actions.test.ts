import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  requireLeader: vi.fn(),
  requireUser: vi.fn(),
  getDb: vi.fn(),
  revalidatePath: vi.fn(),
  invalidateOfficialSongsCache: vi.fn(),
  invalidateExternalSongsCache: vi.fn(),
  recordAudit: vi.fn(),
  notifySongSuggestionAdded: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/auth/session", () => ({
  requireAdmin: mocks.requireAdmin,
  requireLeader: mocks.requireLeader,
  requireUser: mocks.requireUser,
}));
vi.mock("@/lib/db", () => ({ getDb: mocks.getDb }));
vi.mock("@/lib/security/audit", () => ({ recordAudit: mocks.recordAudit }));
vi.mock("@/lib/notifications/service", () => ({
  notifySongSuggestionAdded: mocks.notifySongSuggestionAdded,
}));
vi.mock("@/lib/cache", () => ({
  invalidateOfficialSongsCache: mocks.invalidateOfficialSongsCache,
  invalidateExternalSongsCache: mocks.invalidateExternalSongsCache,
}));

import {
  createSongAction,
  deleteSongAction,
  deleteVersionAction,
  updateVersionAction,
} from "./actions";

const songId = "8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f";
const versionId = "1b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f";
const otherVersionId = "2b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f";

function versionInput(overrides: Record<string, unknown> = {}) {
  return {
    songId,
    versionId,
    label: "  Ao vivo  ",
    performer: "  Banda  ",
    youtubeUrl: "  https://youtu.be/new  ",
    ...overrides,
  };
}

function mockDb({
  songRows = [{ id: songId, bank: "official" }],
  versionRows = [{ id: versionId }],
  duplicateRows = [],
  firstVersionRows = [{ id: versionId }],
}: {
  songRows?: { id: string; bank: string }[];
  versionRows?: { id: string }[];
  duplicateRows?: { id: string }[];
  firstVersionRows?: { id: string }[];
} = {}) {
  const limit = vi
    .fn()
    .mockResolvedValueOnce(songRows)
    .mockResolvedValueOnce(versionRows)
    .mockResolvedValueOnce(duplicateRows)
    .mockResolvedValueOnce(firstVersionRows);
  const orderBy = vi.fn().mockReturnValue({ limit });
  const where = vi.fn().mockReturnValue({ limit, orderBy });
  const from = vi.fn().mockReturnValue({ where });
  const select = vi.fn().mockReturnValue({ from });
  const updateWhere = vi.fn().mockResolvedValue(undefined);
  const updateSet = vi.fn().mockReturnValue({ where: updateWhere });
  const update = vi.fn().mockReturnValue({ set: updateSet });
  mocks.getDb.mockReturnValue({ select, update });
  return { select, limit, update, updateSet, updateWhere };
}

function mockCreateDb(removedSuggestion = false) {
  const songValues = vi.fn().mockReturnValue({
    returning: vi.fn().mockResolvedValue([{ id: songId }]),
  });
  const versionValues = vi.fn().mockResolvedValue(undefined);
  const insert = vi
    .fn()
    .mockReturnValueOnce({ values: songValues })
    .mockReturnValueOnce({ values: versionValues });
  const suggestionWhere = vi.fn().mockReturnValue({
    returning: vi
      .fn()
      .mockResolvedValue(
        removedSuggestion ? [{ id: songId, userId: "member-1" }] : [],
      ),
  });
  const deleteSuggestion = vi.fn().mockReturnValue({ where: suggestionWhere });
  const transaction = vi.fn(
    async (
      callback: (tx: {
        insert: typeof insert;
        delete: typeof deleteSuggestion;
      }) => Promise<void>,
    ) => {
      await callback({ insert, delete: deleteSuggestion });
    },
  );
  mocks.getDb.mockReturnValue({ transaction });
  return {
    songValues,
    versionValues,
    deleteSuggestion,
    suggestionWhere,
    transaction,
  };
}

describe("createSongAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireAdmin.mockResolvedValue({
      id: "admin-1",
      organizationId: "org-1",
    });
    mocks.requireLeader.mockResolvedValue({
      id: "admin-1",
      organizationId: "org-1",
    });
  });

  it("guarda a cifra verificada e devolve o identificador da música", async () => {
    const db = mockCreateDb();

    const result = await createSongAction({
      bank: "official",
      title: "A Casa É Sua",
      mainArtist: "Casa Worship",
      originalKey: "G",
      bpm: "72",
      chordsUrl: "https://www.cifraclub.com.br/casa-worship/a-casa-e-sua/",
      chordsVerified: true,
      versionUrl: "https://youtube.com/watch?v=1",
    });

    expect(result).toEqual({ success: "Música criada.", songId });
    expect(db.songValues).toHaveBeenCalledWith(
      expect.objectContaining({ chordsVerified: true }),
    );
    expect(mocks.invalidateOfficialSongsCache).toHaveBeenCalledWith(songId);
  });

  it("copia tom original, bpm e cifra da primeira versão para o resumo da música", async () => {
    const db = mockCreateDb();

    await createSongAction({
      bank: "official",
      title: "Mais",
      mainArtist: "Lagoinha Worship",
      version: {
        youtubeUrl: "https://www.youtube.com/watch?v=LwsaGDvSPuw",
        originalKey: "D",
        bpm: "80",
        chordsUrl: "https://www.cifraclub.com.br/lagoinha-worship/mais/",
        chordsVerified: true,
      },
    });

    expect(db.songValues).toHaveBeenCalledWith(
      expect.objectContaining({
        originalKey: "D",
        bpm: 80,
        chordsUrl: "https://www.cifraclub.com.br/lagoinha-worship/mais/",
        chordsVerified: true,
      }),
    );
  });

  it("apaga a sugestão de louvores ao guardar no repertório", async () => {
    const db = mockCreateDb(true);

    const result = await createSongAction({
      bank: "external",
      title: "Grande é o Senhor",
      mainArtist: "Casa Worship",
      versionUrl: "https://youtube.com/watch?v=1",
      suggestionId: "3b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f",
    });

    expect(result).toEqual({ success: "Música criada.", songId });
    expect(db.deleteSuggestion).toHaveBeenCalled();
    expect(db.suggestionWhere).toHaveBeenCalled();
    expect(mocks.recordAudit).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "home.suggestion.add_to_repertoire",
      }),
    );
    expect(mocks.notifySongSuggestionAdded).toHaveBeenCalledWith({
      organizationId: "org-1",
      suggestionId: "3b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f",
      recipientUserId: "member-1",
      actorUserId: "admin-1",
    });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/");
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
    mocks.requireAdmin.mockResolvedValue({
      id: "admin-1",
      organizationId: "org-1",
    });
    mocks.requireLeader.mockResolvedValue({
      id: "admin-1",
      organizationId: "org-1",
    });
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
      error: "Esta versão já está registada para esta música.",
    });
    expect(db.update).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("atualiza a versão e limpa a cache", async () => {
    const db = mockDb();

    const result = await updateVersionAction(versionInput());

    expect(result).toEqual({ success: "Versão atualizada." });
    expect(db.updateSet).toHaveBeenCalledWith(
      expect.objectContaining({
        label: "Ao vivo",
        performer: "Banda",
        url: "https://youtu.be/new",
        youtubeUrl: "https://youtu.be/new",
      }),
    );
    expect(db.updateWhere).toHaveBeenCalled();
    expect(mocks.invalidateOfficialSongsCache).toHaveBeenCalledWith(songId);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/repertorio");
    expect(mocks.revalidatePath).toHaveBeenCalledWith(`/repertorio/${songId}`);
  });

  it("sincroniza tom original, bpm e cifra da primeira versão com o resumo da música", async () => {
    const db = mockDb();

    await updateVersionAction(
      versionInput({
        originalKey: "D",
        bpm: "80",
        chordsUrl: "https://www.cifraclub.com.br/get-worship/teu-toque/",
        chordsVerified: true,
      }),
    );

    expect(db.updateSet).toHaveBeenLastCalledWith(
      expect.objectContaining({
        originalKey: "D",
        bpm: 80,
        chordsUrl: "https://www.cifraclub.com.br/get-worship/teu-toque/",
        chordsVerified: true,
      }),
    );
  });

  it("não sincroniza o resumo da música ao editar outra versão", async () => {
    const db = mockDb({
      firstVersionRows: [{ id: otherVersionId }],
    });

    await updateVersionAction(
      versionInput({
        chordsUrl: "https://www.cifraclub.com.br/get-worship/teu-toque/",
        chordsVerified: true,
      }),
    );

    expect(db.updateSet).toHaveBeenCalledTimes(1);
  });

  it("guarda label e performer vazios como nulos", async () => {
    const db = mockDb();

    await updateVersionAction(versionInput({ label: "   ", performer: "" }));

    expect(db.updateSet).toHaveBeenCalledWith(
      expect.objectContaining({
        label: null,
        performer: null,
        url: "https://youtu.be/new",
      }),
    );
  });
});

function mockDeleteDb({
  songRows = [{ id: songId, bank: "official" }],
  removedVersions = [{ id: versionId }],
}: {
  songRows?: { id: string; bank: string }[];
  removedVersions?: { id: string }[];
} = {}) {
  const limit = vi.fn().mockResolvedValue(songRows);
  const selectWhere = vi.fn().mockReturnValue({ limit });
  const selectFrom = vi.fn().mockReturnValue({ where: selectWhere });
  const select = vi.fn().mockReturnValue({ from: selectFrom });
  const returning = vi.fn().mockResolvedValue(removedVersions);
  const deleteWhere = vi.fn().mockReturnValue({ returning });
  const deleteNoReturningWhere = vi.fn().mockResolvedValue(undefined);
  const del = vi
    .fn()
    .mockReturnValueOnce({ where: deleteWhere })
    .mockReturnValueOnce({ where: deleteNoReturningWhere });
  mocks.getDb.mockReturnValue({ select, delete: del });
  return {
    del,
    deleteWhere,
    deleteNoReturningWhere,
    returning,
    selectWhere,
  };
}

describe("deleteVersionAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireAdmin.mockResolvedValue({
      id: "admin-1",
      organizationId: "org-1",
    });
    mocks.requireLeader.mockResolvedValue({
      id: "admin-1",
      organizationId: "org-1",
    });
  });

  function form() {
    const data = new FormData();
    data.set("songId", songId);
    data.set("versionId", versionId);
    return data;
  }

  it("remove a versão e limpa a cache da música", async () => {
    const db = mockDeleteDb();

    const result = await deleteVersionAction(form());

    expect(result).toEqual({ success: "Versão removida." });
    expect(db.del).toHaveBeenCalled();
    expect(mocks.invalidateOfficialSongsCache).toHaveBeenCalledWith(songId);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/repertorio");
    expect(mocks.revalidatePath).toHaveBeenCalledWith(`/repertorio/${songId}`);
  });

  it("mostra erro quando a música ou a versão não existem", async () => {
    mockDeleteDb({ songRows: [] });
    expect(await deleteVersionAction(form())).toEqual({
      error: "Música não encontrada.",
    });

    mockDeleteDb({ removedVersions: [] });
    expect(await deleteVersionAction(form())).toEqual({
      error: "Versão não encontrada.",
    });
  });
});

describe("deleteSongAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireAdmin.mockResolvedValue({
      id: "admin-1",
      organizationId: "org-1",
    });
    mocks.requireLeader.mockResolvedValue({
      id: "admin-1",
      organizationId: "org-1",
    });
  });

  it("remove a música e devolve sucesso", async () => {
    const db = mockDeleteDb();
    const data = new FormData();
    data.set("songId", songId);

    const result = await deleteSongAction(data);

    expect(result).toEqual({ success: "Música eliminada." });
    expect(db.del).toHaveBeenCalled();
    expect(mocks.invalidateOfficialSongsCache).toHaveBeenCalledWith(songId);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/repertorio");
  });

  it("mostra erro quando a música não existe", async () => {
    mockDeleteDb({ songRows: [] });
    const data = new FormData();
    data.set("songId", songId);

    expect(await deleteSongAction(data)).toEqual({
      error: "Música não encontrada.",
    });
  });
});
