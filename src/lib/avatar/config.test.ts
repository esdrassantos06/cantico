import { describe, expect, it } from "vitest";
import {
  AVATAR_DEFAULTS,
  AVATAR_OPTIONS,
  AVATAR_STEPS,
  avatarColor,
  avatarOptionLabel,
  avatarOptions,
  describeAvatar,
  parseAvatarConfig,
  validateAvatarConfig,
} from "./config";

describe("avatar config", () => {
  it("usa valores predefinidos quando não há configuração", () => {
    expect(parseAvatarConfig(null)).toEqual(AVATAR_DEFAULTS);
    expect(parseAvatarConfig("inválido")).toEqual(AVATAR_DEFAULTS);
    expect(parseAvatarConfig([])).toEqual(AVATAR_DEFAULTS);
  });

  it("mantém valores válidos e ignora valores desconhecidos", () => {
    expect(
      parseAvatarConfig({
        head: "oval",
        skin: "deep",
        hair: "curly",
        instrument: "bass",
        top: "nao-existe",
      }),
    ).toEqual({
      ...AVATAR_DEFAULTS,
      head: "oval",
      skin: "deep",
      hair: "curly",
      instrument: "bass",
    });
  });

  it("devolve a cor de uma opção com fallback seguro", () => {
    expect(avatarColor("topColor", "rose")).toBe("#be185d");
    expect(avatarColor("shoeColor", "desconhecido")).toBe(
      AVATAR_OPTIONS.shoeColor[0].color,
    );
  });

  it("organiza os passos do editor pela ordem pedida e cobre todas as opções", () => {
    expect(AVATAR_STEPS.map((step) => step.id)).toEqual([
      "head",
      "hair",
      "face",
      "hat",
      "accessory",
      "top",
      "shoes",
      "instrument",
    ]);
    const covered = AVATAR_STEPS.flatMap((step) =>
      step.groups.map((group) => group.key),
    ).sort();
    expect(covered).toEqual(Object.keys(AVATAR_OPTIONS).sort());
  });

  it("valida estritamente a configuração recebida pelo servidor", () => {
    expect(validateAvatarConfig(AVATAR_DEFAULTS)).toEqual({
      ok: true,
      config: AVATAR_DEFAULTS,
    });
    expect(
      validateAvatarConfig({ ...AVATAR_DEFAULTS, instrument: "theremin" }),
    ).toEqual({
      ok: false,
      error: "Uma das opções do avatar não é válida.",
    });
    const missing: Record<string, unknown> = { ...AVATAR_DEFAULTS };
    delete missing.hatColor;
    expect(validateAvatarConfig(missing).ok).toBe(false);
    expect(validateAvatarConfig(null).ok).toBe(false);
  });

  it("descreve o avatar com o instrumento em primeiro lugar", () => {
    const config = parseAvatarConfig({
      hair: "curly",
      hat: "cap",
      accessory: "sunglasses",
      instrument: "guitar",
      top: "jacket",
    });
    expect(describeAvatar(config).slice(0, 5)).toEqual([
      "Guitarra",
      "Caracóis",
      "Boné",
      "Óculos de sol",
      "Casaco",
    ]);
    expect(describeAvatar(parseAvatarConfig(null))).toEqual([
      "Curto",
      "T-shirt",
      "Calças",
      "Ténis",
    ]);
    expect(avatarOptionLabel("shoes", "sneakers")).toBe("Ténis");
    expect(avatarOptions("instrument").map((option) => option.value)).toEqual(
      expect.arrayContaining([
        "microphone",
        "drumsticks",
        "acoustic",
        "guitar",
        "bass",
      ]),
    );
  });
});
