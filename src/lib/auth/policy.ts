export const AUTH_SESSION_EXPIRES_IN_SECONDS = 60 * 60 * 24 * 90;
export const AUTH_SESSION_UPDATE_AGE_SECONDS = 60 * 60 * 24 * 30;
export const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const USER_ROLES = ["admin", "user"] as const;

export type UserRole = (typeof USER_ROLES)[number];

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isUserRole(value: unknown): value is UserRole {
  return value === "admin" || value === "user";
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
  if (pathname.startsWith("/api/auth")) return true;
  if (pathname === "/api/health") return true;
  if (pathname === "/manifest.webmanifest") return true;
  return false;
}
