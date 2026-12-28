import { describe, expect, it } from "vitest";
import {
  generateInviteLinkToken,
  hashInviteLinkToken,
  inviteLinkExpiry,
  isInviteLinkUsable,
} from "./invite-links";

describe("convites de membros por link", () => {
  it("gera token aleatório e guarda apenas o hash", () => {
    const first = generateInviteLinkToken();
    const second = generateInviteLinkToken();
    expect(first).not.toBe(second);
    expect(hashInviteLinkToken(first)).toHaveLength(64);
    expect(hashInviteLinkToken(first)).toBe(hashInviteLinkToken(first));
  });

  it("expira ao fim de uma hora e deixa de ser usável após revogação", () => {
    const now = new Date("2026-12-28T10:00:00.000Z");
    const expiresAt = inviteLinkExpiry(now);
    expect(expiresAt.getTime() - now.getTime()).toBe(60 * 60 * 1000);
    expect(isInviteLinkUsable({ revokedAt: null, expiresAt }, now)).toBe(true);
    expect(
      isInviteLinkUsable({ revokedAt: now, expiresAt }, now),
    ).toBe(false);
    expect(
      isInviteLinkUsable(
        { revokedAt: null, expiresAt },
        new Date("2026-12-28T11:00:01.000Z"),
      ),
    ).toBe(false);
  });
});
