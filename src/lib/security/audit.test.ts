import { describe, expect, it } from "vitest";
import { sanitizeAuditMetadata } from "./audit";

describe("audit metadata sanitization", () => {
  it("remove tokens, palavras-passe, chaves, corpos de email e dados de push", () => {
    const sanitized = sanitizeAuditMetadata({
      eventId: "ev-1",
      token: "segredo",
      tokenHash: "hash",
      password: "12345678",
      apiKey: "chave",
      privateKey: "privada",
      emailBody: "corpo",
      html: "<p>email</p>",
      pushPayload: { endpoint: "https://push" },
      nested: {
        authorization: "Bearer x",
        safe: "mantido",
        secretValue: "removido",
      },
      list: [{ cookie: "a", name: "ok" }],
    });

    expect(sanitized).toEqual({
      eventId: "ev-1",
      nested: { safe: "mantido" },
      list: [{ name: "ok" }],
    });
  });

  it("devolve null quando não há metadados", () => {
    expect(sanitizeAuditMetadata(undefined)).toBeNull();
  });

  it("limita o tamanho de texto livre", () => {
    const sanitized = sanitizeAuditMetadata({ note: "a".repeat(900) });
    expect((sanitized?.note as string).length).toBe(500);
  });
});
