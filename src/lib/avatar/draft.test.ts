import { afterEach, describe, expect, it, vi } from "vitest";
import { AVATAR_DEFAULTS, parseAvatarConfig } from "./config";
import {
  avatarDraftChosenStepsStorageKey,
  avatarDraftStorageKey,
  clearAllAvatarDrafts,
  clearAvatarDraft,
  readAvatarDraft,
  readAvatarDraftChosenSteps,
  saveAvatarDraft,
  saveAvatarDraftChosenSteps,
} from "./draft";

function mockStorage() {
  const values = new Map<string, string>();
  const localStorage = {
    get length() {
      return values.size;
    },
    key: (index: number) => Array.from(values.keys())[index] ?? null,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
    removeItem: (key: string) => {
      values.delete(key);
    },
  };
  vi.stubGlobal("window", { localStorage });
  return { values, localStorage };
}

describe("rascunho do avatar", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("guarda, lê e limpa o rascunho por utilizador", () => {
    const { values } = mockStorage();
    const config = parseAvatarConfig({
      ...AVATAR_DEFAULTS,
      hair: "curly",
      instrument: "bass",
    });

    saveAvatarDraft("user-1", config);
    saveAvatarDraftChosenSteps("user-1", ["hair", "instrument"]);

    expect(values.has(avatarDraftStorageKey("user-1"))).toBe(true);
    expect(values.has(avatarDraftChosenStepsStorageKey("user-1"))).toBe(true);
    expect(readAvatarDraft("user-1")).toEqual(config);
    expect(readAvatarDraftChosenSteps("user-1")).toEqual([
      "hair",
      "instrument",
    ]);
    expect(readAvatarDraft("user-2")).toBeNull();

    clearAvatarDraft("user-1");
    expect(readAvatarDraft("user-1")).toBeNull();
    expect(readAvatarDraftChosenSteps("user-1")).toBeNull();
  });

  it("ignora etapas escolhidas inválidas", () => {
    const { values } = mockStorage();
    values.set(avatarDraftChosenStepsStorageKey("user-1"), "{invalido");
    expect(readAvatarDraftChosenSteps("user-1")).toBeNull();
    values.set(
      avatarDraftChosenStepsStorageKey("user-1"),
      JSON.stringify(["hair", 2, "instrument"]),
    );
    expect(readAvatarDraftChosenSteps("user-1")).toEqual([
      "hair",
      "instrument",
    ]);
  });

  it("limpa todos os rascunhos de avatar sem apagar outras preferências", () => {
    const { values } = mockStorage();
    saveAvatarDraft("user-1", AVATAR_DEFAULTS);
    saveAvatarDraft("user-2", AVATAR_DEFAULTS);
    values.set("cantico:tema", "dark");

    clearAllAvatarDrafts();

    expect(Array.from(values.keys())).toEqual(["cantico:tema"]);
  });

  it("ignora rascunhos corrompidos ou com opções inválidas", () => {
    const { values } = mockStorage();
    const key = avatarDraftStorageKey("user-1");

    values.set(key, "{invalido");
    expect(readAvatarDraft("user-1")).toBeNull();

    values.set(key, JSON.stringify({ ...AVATAR_DEFAULTS, hat: "inexistente" }));
    expect(readAvatarDraft("user-1")).toBeNull();
  });

  it("não rebenta quando o armazenamento local está indisponível", () => {
    vi.stubGlobal("window", {
      localStorage: {
        getItem: () => {
          throw new Error("sem armazenamento");
        },
        setItem: () => {
          throw new Error("sem armazenamento");
        },
        removeItem: () => {
          throw new Error("sem armazenamento");
        },
      },
    });

    expect(() => saveAvatarDraft("user-1", AVATAR_DEFAULTS)).not.toThrow();
    expect(readAvatarDraft("user-1")).toBeNull();
    expect(() => clearAvatarDraft("user-1")).not.toThrow();
  });
});
