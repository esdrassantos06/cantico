import { createHash, randomBytes } from "node:crypto";
import { INVITE_LINK_TTL_MS } from "./policy";

export function generateInviteLinkToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashInviteLinkToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function inviteLinkExpiry(now: Date = new Date()): Date {
  return new Date(now.getTime() + INVITE_LINK_TTL_MS);
}

export function isInviteLinkUsable(
  link: { revokedAt: Date | string | null; expiresAt: Date | string },
  now: Date = new Date(),
): boolean {
  if (link.revokedAt) return false;
  return new Date(link.expiresAt).getTime() > now.getTime();
}
