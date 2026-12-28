import { describe, expect, it } from "vitest";
import {
  AUTH_SESSION_EXPIRES_IN_SECONDS,
  AUTH_SESSION_UPDATE_AGE_SECONDS,
  INVITE_TTL_MS,
  PASSWORD_RESET_TTL_SECONDS,
  acceptInviteSchema,
  createInviteSchema,
  isInviteUsable,
  isPublicPath,
  isUserRole,
  loginSchema,
  normalizeEmail,
  resetPasswordSchema,
  updateNameSchema,
} from "./policy";

describe("auth policy", () => {
  it("configura sessões de 90 dias com renovação a cada 30 dias", () => {
    expect(AUTH_SESSION_EXPIRES_IN_SECONDS).toBe(60 * 60 * 24 * 90);
    expect(AUTH_SESSION_UPDATE_AGE_SECONDS).toBe(60 * 60 * 24 * 30);
  });

  it("mantém convites válidos por 7 dias", () => {
    expect(INVITE_TTL_MS).toBe(7 * 24 * 60 * 60 * 1000);
  });

  it("mantém links de recuperação de palavra-passe válidos por 1 hora", () => {
    expect(PASSWORD_RESET_TTL_SECONDS).toBe(60 * 60);
  });

  it("valida a nova palavra-passe e a confirmação", () => {
    expect(
      resetPasswordSchema.safeParse({
        token: "token",
        newPassword: "senha123",
        confirmPassword: "senha123",
      }).success,
    ).toBe(true);
    expect(
      resetPasswordSchema.safeParse({
        token: "token",
        newPassword: "curta",
        confirmPassword: "curta",
      }).success,
    ).toBe(false);
    const mismatch = resetPasswordSchema.safeParse({
      token: "token",
      newPassword: "senha123",
      confirmPassword: "senha124",
    });
    expect(mismatch.success).toBe(false);
    if (!mismatch.success) {
      expect(mismatch.error.issues[0]?.message).toBe(
        "As palavras-passe não coincidem.",
      );
    }
  });

  it("normaliza emails removendo espaços e maiúsculas", () => {
    expect(normalizeEmail("  Ana@Igreja.ORG ")).toBe("ana@igreja.org");
  });

  it("valida papéis permitidos", () => {
    expect(isUserRole("admin")).toBe(true);
    expect(isUserRole("member")).toBe(true);
    expect(isUserRole("leader")).toBe(true);
    expect(isUserRole("minister")).toBe(true);
    expect(isUserRole("user")).toBe(false);
    expect(isUserRole("owner")).toBe(false);
  });

  it("considera convite utilizável quando pendente e não expirado", () => {
    const now = new Date("2026-12-24T12:00:00Z");
    expect(
      isInviteUsable(
        { acceptedAt: null, expiresAt: new Date("2026-12-25T12:00:00Z") },
        now,
      ),
    ).toBe(true);
    expect(
      isInviteUsable(
        { acceptedAt: null, expiresAt: new Date("2026-12-23T12:00:00Z") },
        now,
      ),
    ).toBe(false);
    expect(
      isInviteUsable(
        {
          acceptedAt: new Date("2026-12-20T12:00:00Z"),
          expiresAt: new Date("2026-12-25T12:00:00Z"),
        },
        now,
      ),
    ).toBe(false);
  });

  it("identifica rotas públicas e protegidas", () => {
    expect(isPublicPath("/login")).toBe(true);
    expect(isPublicPath("/convite/abc123")).toBe(true);
    expect(isPublicPath("/redefinir")).toBe(true);
    expect(isPublicPath("/api/auth/sign-in/email")).toBe(true);
    expect(isPublicPath("/api/health")).toBe(true);
    expect(isPublicPath("/")).toBe(false);
    expect(isPublicPath("/eventos")).toBe(false);
    expect(isPublicPath("/admin/convites")).toBe(false);
    expect(isPublicPath("/partilhar/eventos/token")).toBe(true);
    expect(isPublicPath("/partilhar/musicas/id")).toBe(true);
  });

  it("valida atualização do próprio nome", () => {
    expect(updateNameSchema.safeParse({ name: "Ana Paula" }).success).toBe(
      true,
    );
    expect(updateNameSchema.safeParse({ name: "A" }).success).toBe(false);
    expect(updateNameSchema.safeParse({ name: "a".repeat(121) }).success).toBe(
      false,
    );
  });

  it("limita o tamanho dos campos de autenticação", () => {
    expect(
      loginSchema.safeParse({
        email: `${"a".repeat(250)}@example.com`,
        password: "12345678",
      }).success,
    ).toBe(false);
    expect(
      acceptInviteSchema.safeParse({
        token: "token",
        name: "a".repeat(121),
        password: "12345678",
      }).success,
    ).toBe(false);
    expect(
      acceptInviteSchema.safeParse({
        token: "token",
        name: "Ana",
        password: "a".repeat(129),
      }).success,
    ).toBe(false);
    expect(
      createInviteSchema.safeParse({
        email: `${"a".repeat(250)}@example.com`,
        role: "user",
      }).success,
    ).toBe(false);
  });
});
