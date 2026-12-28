import { z } from "zod";

export const AUTH_SESSION_EXPIRES_IN_SECONDS = 60 * 60 * 24 * 90;
export const AUTH_SESSION_UPDATE_AGE_SECONDS = 60 * 60 * 24 * 30;
export const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const INVITE_LINK_TTL_MS = 60 * 60 * 1000;
export const PASSWORD_RESET_TTL_SECONDS = 60 * 60;
export const USER_ROLES = [
  "master",
  "admin",
  "leader",
  "minister",
  "member",
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isUserRole(value: unknown): value is UserRole {
  return (
    value === "master" ||
    value === "admin" ||
    value === "leader" ||
    value === "minister" ||
    value === "member"
  );
}

export function legacyRoleToOrganizationRole(
  value: unknown,
): Exclude<UserRole, "master"> {
  if (isUserRole(value)) {
    return value === "master" ? "admin" : value;
  }
  return value === "admin" ? "admin" : "member";
}

export function isInviteUsable(
  invite: { acceptedAt: Date | string | null; expiresAt: Date | string },
  now: Date = new Date(),
): boolean {
  if (invite.acceptedAt) return false;
  return new Date(invite.expiresAt).getTime() > now.getTime();
}

export function isPublicPath(pathname: string): boolean {
  if (pathname === "/login") return true;
  if (pathname.startsWith("/convite/")) return true;
  if (pathname === "/redefinir") return true;
  if (pathname.startsWith("/partilhar/")) return true;
  if (pathname === "/privacidade") return true;
  if (pathname === "/offline" || pathname.startsWith("/offline/")) return true;
  if (pathname.startsWith("/api/auth")) return true;
  if (pathname === "/api/health") return true;
  if (pathname === "/manifest.webmanifest") return true;
  return false;
}

export const loginSchema = z.object({
  email: z.email("Email inválido.").max(254, "Email muito longo."),
  password: z
    .string()
    .min(1, "Informe a palavra-passe.")
    .max(128, "Palavra-passe muito longa."),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const acceptInviteSchema = z.object({
  token: z.string().min(1).max(256),
  name: z
    .string()
    .max(120, "Nome muito longo.")
    .refine(
      (value) => value.trim().length >= 2,
      "Informe o seu nome completo.",
    ),
  password: z
    .string()
    .min(8, "A palavra-passe precisa de ter pelo menos 8 caracteres.")
    .max(128),
});
export type AcceptInviteInput = z.infer<typeof acceptInviteSchema>;

export const acceptInviteLinkSchema = z.object({
  token: z.string().min(1).max(256),
  name: z
    .string()
    .max(120, "Nome muito longo.")
    .refine(
      (value) => value.trim().length >= 2,
      "Informe o seu nome completo.",
    ),
  email: z.email("Email inválido.").max(254, "Email muito longo."),
  password: z
    .string()
    .min(8, "A palavra-passe precisa de ter pelo menos 8 caracteres.")
    .max(128),
});
export type AcceptInviteLinkInput = z.infer<typeof acceptInviteLinkSchema>;

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1).max(256),
    newPassword: z
      .string()
      .min(8, "A palavra-passe precisa de ter pelo menos 8 caracteres.")
      .max(128, "Palavra-passe muito longa."),
    confirmPassword: z.string().min(1, "Confirme a palavra-passe."),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    message: "As palavras-passe não coincidem.",
    path: ["confirmPassword"],
  });
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const createInviteSchema = z.object({
  email: z.email("Email inválido.").max(254, "Email muito longo."),
  role: z.enum(["admin", "user"]),
});
export type CreateInviteInput = z.infer<typeof createInviteSchema>;

export const updateNameSchema = z.object({
  name: z
    .string()
    .max(120, "Nome muito longo.")
    .refine(
      (value) => value.trim().length >= 2,
      "Informe o seu nome completo.",
    ),
});
export type UpdateNameInput = z.infer<typeof updateNameSchema>;
