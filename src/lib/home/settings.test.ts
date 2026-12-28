import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  select: vi.fn(),
  from: vi.fn(),
  where: vi.fn(),
  upsert: vi.fn(),
  remove: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  getDb: () => ({
    select: (...args: unknown[]) => {
      mocks.select(...args);
      return {
        from: (...fromArgs: unknown[]) => {
          mocks.from(...fromArgs);
          return {
            where: (...whereArgs: unknown[]) => mocks.where(...whereArgs),
          };
        },
      };
    },
  }),
}));
vi.mock("@/lib/db/schema", () => ({
  installationSetting: {
    key: "key",
    value: "value",
    organizationId: "organizationId",
  },
}));
vi.mock("@/lib/settings/installation", () => ({
  getOrganizationSettings: vi.fn(),
  upsertOrganizationSetting: mocks.upsert,
  deleteOrganizationSetting: mocks.remove,
}));

import {
  DEFAULT_GIVING_OPTIONS,
  filterVisibleGivingOptions,
  getHomeSettings,
  saveGivingOptions,
  saveHomeNotice,
} from "./settings";

describe("filterVisibleGivingOptions", () => {
  it("mostra apenas opções com método e dados preenchidos", () => {
    expect(
      filterVisibleGivingOptions([
        { method: "MB Way", details: "912 345 678" },
        { method: "IBAN", details: "   " },
        { method: " ", details: "PT50 0000" },
        { method: "PIX", details: "chave-pix" },
      ]),
    ).toEqual([
      { method: "MB Way", details: "912 345 678" },
      { method: "PIX", details: "chave-pix" },
    ]);
  });

  it("devolve lista vazia quando não há opções completas", () => {
    expect(
      filterVisibleGivingOptions([
        { method: "PIX", details: "" },
        { method: "", details: "IBAN" },
      ]),
    ).toEqual([]);
  });
});

describe("getHomeSettings", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("devolve valores predefinidos quando não há configurações", async () => {
    mocks.where.mockResolvedValue([]);

    await expect(getHomeSettings("org-1")).resolves.toEqual({
      notice: null,
      givingOptions: DEFAULT_GIVING_OPTIONS,
    });
  });

  it("lê aviso e opções válidas, filtrando entradas inválidas", async () => {
    mocks.where.mockResolvedValue([
      { key: "home_notice", value: "  Culto às 10h  " },
      {
        key: "home_giving_options",
        value: JSON.stringify([
          { method: " MB Way ", details: " 912 345 678 " },
          { method: "IBAN", details: "" },
          { method: 1, details: "x" },
          null,
        ]),
      },
    ]);

    await expect(getHomeSettings("org-1")).resolves.toEqual({
      notice: "Culto às 10h",
      givingOptions: [
        { method: "MB Way", details: "912 345 678" },
        { method: "IBAN", details: "" },
      ],
    });
  });

  it("usa valores predefinidos quando o JSON é inválido ou não é lista", async () => {
    mocks.where.mockResolvedValue([
      { key: "home_giving_options", value: "{inválido" },
    ]);
    await expect(getHomeSettings("org-1")).resolves.toMatchObject({
      givingOptions: DEFAULT_GIVING_OPTIONS,
    });

    mocks.where.mockResolvedValue([
      { key: "home_giving_options", value: JSON.stringify({}) },
    ]);
    await expect(getHomeSettings("org-1")).resolves.toMatchObject({
      givingOptions: DEFAULT_GIVING_OPTIONS,
    });
  });
});

describe("saveHomeNotice e saveGivingOptions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.upsert.mockResolvedValue(undefined);
    mocks.remove.mockResolvedValue(undefined);
  });

  it("guarda aviso aparado ou remove quando vazio", async () => {
    await saveHomeNotice("org-1", "  Aviso  ");
    expect(mocks.upsert).toHaveBeenCalledWith(
      "org-1",
      "home_notice",
      "Aviso",
      "Aviso mostrado na página inicial.",
    );

    await saveHomeNotice("org-1", "   ");
    expect(mocks.remove).toHaveBeenCalledWith("org-1", "home_notice");
  });

  it("guarda opções serializadas", async () => {
    const options = [{ method: "PIX", details: "chave" }];
    await saveGivingOptions("org-1", options);
    expect(mocks.upsert).toHaveBeenCalledWith(
      "org-1",
      "home_giving_options",
      JSON.stringify(options),
      "Opções de dízimos e ofertas mostradas na página inicial.",
    );
  });
});
