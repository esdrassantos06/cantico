import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  requireLeader: vi.fn(),
  getDb: vi.fn(),
  revalidatePath: vi.fn(),
  invalidateOfficialSongsCache: vi.fn(),
  invalidateExternalSongsCache: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/auth/session", () => ({
  requireAdmin: mocks.requireAdmin,
  requireLeader: mocks.requireLeader,
}));
vi.mock("@/lib/db", () => ({ getDb: mocks.getDb }));
vi.mock("@/lib/cache", () => ({
  invalidateOfficialSongsCache: mocks.invalidateOfficialSongsCache,
  invalidateExternalSongsCache: mocks.invalidateExternalSongsCache,
}));
vi.mock("@/lib/security/audit", () => ({
  recordAudit: vi.fn().mockResolvedValue(undefined),
}));

import { importSongsAction } from "./import-actions";

const songId = "8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f";

function mockImportDb() {
  const where = vi.fn().mockResolvedValue([]);
  const leftJoin = vi.fn().mockReturnValue({ where });
  const from = vi.fn().mockReturnValue({ leftJoin });
  const select = vi.fn().mockReturnValue({ from });
  const songValues = vi.fn().mockReturnValue({
    returning: vi.fn().mockResolvedValue([{ id: songId }]),
  });
  const versionValues = vi.fn().mockResolvedValue(undefined);
  let insertCount = 0;
  const insert = vi.fn(() => {
    insertCount += 1;
    return insertCount % 2 === 1
      ? { values: songValues }
      : { values: versionValues };
  });
  const transaction = vi.fn(
    async (callback: (tx: { insert: typeof insert }) => Promise<void>) => {
      await callback({ insert });
    },
  );
  mocks.getDb.mockReturnValue({ select, transaction });
  return { songValues, versionValues };
}

function importItem(overrides: Record<string, unknown> = {}) {
  return {
    title: "A Casa É Sua",
    mainArtist: "Casa Worship",
    versionUrl: "https://youtube.com/watch?v=1",
    originalKey: "G",
    chordsUrl: "https://www.cifraclub.com.br/casa-worship/a-casa-e-sua/",
    chordsVerified: false,
    issues: [],
    ...overrides,
  };
}

describe("importSongsAction", () => {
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

  it("guarda o estado de cifra verificada de cada música importada", async () => {
    const db = mockImportDb();

    const result = await importSongsAction({
      bank: "official",
      items: [
        importItem({ chordsVerified: true }),
        importItem({
          title: "Outra Música",
          versionUrl: "https://youtube.com/watch?v=2",
          chordsVerified: false,
        }),
      ],
    });

    expect(result).toEqual({ success: "2 música(s) importada(s)." });
    expect(db.songValues).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ chordsVerified: true }),
    );
    expect(db.songValues).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ chordsVerified: false }),
    );
  });

  it("assume cifra não verificada quando o item não traz o campo", async () => {
    const db = mockImportDb();
    const item = importItem();
    delete (item as Record<string, unknown>).chordsVerified;

    await importSongsAction({ bank: "external", items: [item] });

    expect(db.songValues).toHaveBeenCalledWith(
      expect.objectContaining({ chordsVerified: false }),
    );
  });
});
