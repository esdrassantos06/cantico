"use server";

import { and, eq, gt, isNull } from "drizzle-orm";
import { headers } from "next/headers";
import { hashPassword } from "better-auth/crypto";
import {
  acceptInviteLinkSchema,
  normalizeEmail,
  type AcceptInviteLinkInput,
} from "@/lib/auth/policy";
import {
  hashInviteLinkToken,
  isInviteLinkUsable,
} from "@/lib/auth/invite-links";
import { getDb } from "@/lib/db";
import { inviteLink, pendingMember, user } from "@/lib/db/schema";
import {
  RATE_LIMIT_RULES,
  consumeRateLimit,
  getClientIp,
  rateLimitErrorMessage,
} from "@/lib/security/rate-limit";

export type AcceptInviteLinkState = { error?: string; success?: string };

export async function registerViaInviteLinkAction(
  input: AcceptInviteLinkInput,
): Promise<AcceptInviteLinkState> {
  const parsed = acceptInviteLinkSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }
  const db = getDb();
  const tokenHash = hashInviteLinkToken(parsed.data.token);
  const [link] = await db
    .select()
    .from(inviteLink)
    .where(
      and(
        eq(inviteLink.tokenHash, tokenHash),
        isNull(inviteLink.revokedAt),
        gt(inviteLink.expiresAt, new Date()),
      ),
    )
    .limit(1);
  if (!link || !isInviteLinkUsable(link)) {
    return { error: "Link inválido, expirado ou revogado." };
  }
  const ip = getClientIp(await headers());
  const limit = await consumeRateLimit(
    `invite-link-accept:${ip}`,
    RATE_LIMIT_RULES.memberInviteLinkAccept,
  );
  if (!limit.allowed) {
    return { error: rateLimitErrorMessage(limit.retryAfterSeconds ?? 60) };
  }
  const email = normalizeEmail(parsed.data.email);
  const [existingUser] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, email))
    .limit(1);
  if (existingUser) {
    return { error: "Já existe uma conta para este email. Faça login." };
  }
  const [existingPending] = await db
    .select({ id: pendingMember.id })
    .from(pendingMember)
    .where(
      and(
        eq(pendingMember.organizationId, link.organizationId),
        eq(pendingMember.email, email),
      ),
    )
    .limit(1);
  if (existingPending) {
    return { error: "Já existe um pedido pendente para este email." };
  }
  const passwordHash = await hashPassword(parsed.data.password);
  await db.insert(pendingMember).values({
    organizationId: link.organizationId,
    name: parsed.data.name.trim(),
    email,
    passwordHash,
  });
  return {
    success:
      "Pedido enviado. A sua conta fica pendente até ser aprovada por um administrador.",
  };
}
