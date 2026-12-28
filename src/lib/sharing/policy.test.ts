import { describe, expect, it } from "vitest";
import {
  canViewPublicEvent,
  generateShareToken,
  hashShareToken,
  isShareTokenFormat,
  publicEventPath,
  publicSongPath,
} from "./policy";

describe("public sharing policy", () => {
  it("gera tokens aleatórios seguros e distintos", () => {
    const first = generateShareToken();
    const second = generateShareToken();
    expect(first).not.toBe(second);
    expect(first.length).toBeGreaterThanOrEqual(43);
    expect(isShareTokenFormat(first)).toBe(true);
    expect(isShareTokenFormat("curto")).toBe(false);
  });

  it("guarda apenas o hash SHA-256 do token", () => {
    const hash = hashShareToken("token-de-teste");
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(hash).not.toContain("token-de-teste");
    expect(hashShareToken("token-de-teste")).toBe(hash);
    expect(hashShareToken("outro-token")).not.toBe(hash);
  });

  it("só permite ver eventos finalizados com link ativo", () => {
    expect(canViewPublicEvent("finalized", null)).toBe(true);
    expect(canViewPublicEvent("draft", null)).toBe(false);
    expect(canViewPublicEvent("cancelled", null)).toBe(false);
    expect(canViewPublicEvent("finalized", new Date())).toBe(false);
  });

  it("constrói rotas públicas", () => {
    expect(publicEventPath("abc")).toBe("/partilhar/eventos/abc");
    expect(publicSongPath("id-1")).toBe("/partilhar/musicas/id-1");
  });
});
