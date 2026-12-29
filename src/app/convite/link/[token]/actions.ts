"use server";

import { and, eq, gt, inArray, isNull } from "drizzle-orm";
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
import {
  inviteLink,
  organization,
  organizationMember,
  pendingMember,
  user,
} from "@/lib/db/schema";
import { sendNoticeEmail } from "@/lib/email/brevo";
import { parsePublicEnv } from "@/lib/env";
import { notifyMemberApprovalRequested } from "@/lib/notifications/service";
import {
  RATE_LIMIT_RULES,
  consumeRateLimit,
  getClientIp,
  rateLimitErrorMessage,
} from "@/lib/security/rate-limit";

export type AcceptInviteLinkState = { error?: string; success?: string };

async function sendApprovalRequestEmails(input: {
  organizationId: string;
  applicantName: string;
  applicantEmail: string;
}): Promise<void> {
  try {
    const db = getDb();
    const [brand] = await db
      .select({
        name: organization.name,
        logoLargeUrl: organization.logoLargeUrl,
        logoSmallUrl: organization.logoSmallUrl,
        faviconUrl: organization.faviconUrl,
      })
      .from(organization)
      .where(eq(organization.id, input.organizationId))
      .limit(1);
    const recipients = await db
      .selectDistinct({ email: user.email })
      .from(organizationMember)
      .innerJoin(user, eq(user.id, organizationMember.userId))
      .where(
        and(
          eq(organizationMember.organizationId, input.organizationId),
          inArray(organizationMember.role, ["admin", "leader"]),
        ),
      );
    if (recipients.length === 0) return;
    const appUrl = parsePublicEnv().NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
    const brandName = brand?.name ?? "Cântico";
    await Promise.allSettled(
      recipients.map((recipient) =>
        sendNoticeEmail({
          to: recipient.email,
          eyebrow: "Adesões",
          title: "Novo pedido de adesão",
          message: `${input.applicantName} (${input.applicantEmail}) pediu para aderir a ${brandName}.`,
          ctaLabel: "Ver pedidos",
          ctaUrl: `${appUrl}/admin/convites`,
          brandName,
          brandLogoUrl:
            brand?.logoLargeUrl ??
            brand?.logoSmallUrl ??
            brand?.faviconUrl ??
            null,
        }),
      ),
    );
  } catch {
    // O envio de email é best-effort e não deve impedir o pedido de adesão.
  }
}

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
  const [pending] = await db
    .insert(pendingMember)
    .values({
      organizationId: link.organizationId,
      name: parsed.data.name.trim(),
      email,
      passwordHash,
    })
    .returning({ id: pendingMember.id });
  await notifyMemberApprovalRequested({
    organizationId: link.organizationId,
    pendingId: pending.id,
  });
  await sendApprovalRequestEmails({
    organizationId: link.organizationId,
    applicantName: parsed.data.name.trim(),
    applicantEmail: email,
  });
  return {
    success:
      "Pedido enviado. A sua conta fica pendente até ser aprovada por um administrador.",
  };
}
