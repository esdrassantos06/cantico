import { randomBytes } from "node:crypto";

export function generateShareToken(): string {
  return randomBytes(32).toString("base64url");
}

export function isShareTokenFormat(value: string): boolean {
  return /^[A-Za-z0-9_-]{32,128}$/.test(value);
}

export function canViewPublicEvent(
  status: string,
  shareRevokedAt: Date | null,
): boolean {
  return status === "finalized" && shareRevokedAt === null;
}

export function publicEventPath(token: string): string {
  return `/partilhar/eventos/${token}`;
}

export function publicSongPath(songId: string): string {
  return `/partilhar/musicas/${songId}`;
}
