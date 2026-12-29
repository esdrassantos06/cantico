"use server";

import { randomUUID } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { normalizeEmail } from "@/lib/auth/policy";
import {
  generateInviteLinkToken,
  hashInviteLinkToken,
  inviteLinkExpiry,
} from "@/lib/auth/invite-links";
import { requireLeader } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import {
  account,
  inviteLink,
  organization,
  organizationMember,
  pendingMember,
  user,
} from "@/lib/db/schema";
import { sendNoticeEmail } from "@/lib/email/brevo";
import { parsePublicEnv } from "@/lib/env";
import { recordAudit } from "@/lib/security/audit";
import {
  RATE_LIMIT_RULES,
  consumeRateLimit,
  rateLimitErrorMessage,
} from "@/lib/security/rate-limit";

export type InviteLinkActionState = {
  ok?: true;
  linkId?: string;
  url?: string;
  error?: string;
};

export async function createMemberInviteLinkAction(): Promise<InviteLinkActionState> {
  const admin = await requireLeader();
  const limit = await consumeRateLimit(
    `invite-link-create:${admin.id}`,
    RATE_LIMIT_RULES.memberInviteLinkCreate,
  );
  if (!limit.allowed) {
    return {
      error: rateLimitErrorMessage(limit.retryAfterSeconds ?? 60),
    };
  }
  const token = generateInviteLinkToken();
  const expiresAt = inviteLinkExpiry();
  const [created] = await getDb()
    .insert(inviteLink)
    .values({
      organizationId: admin.organizationId,
      tokenHash: hashInviteLinkToken(token),
      createdBy: admin.id,
      expiresAt,
    })
    .returning({ id: inviteLink.id });
  await recordAudit({
    actorUserId: admin.id,
    organizationId: admin.organizationId,
    action: "invite_link.create",
    entityType: "invite_link",
    entityId: created.id,
    metadata: { expiresAt: expiresAt.toISOString() },
  });
  revalidatePath("/admin/convites");
  const appUrl = parsePublicEnv().NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  return {
    ok: true,
    linkId: created.id,
    url: `${appUrl}/convite/link/${token}`,
  };
}

export async function revokeMemberInviteLinkAction(input: {
  linkId: string;
}): Promise<{ ok?: true; error?: string }> {
  const admin = await requireLeader();
  const parsed = z.object({ linkId: z.uuid() }).safeParse(input);
  if (!parsed.success) return { error: "Link inválido." };
  const [revoked] = await getDb()
    .update(inviteLink)
    .set({ revokedAt: new Date() })
    .where(
      and(
        eq(inviteLink.id, parsed.data.linkId),
        eq(inviteLink.organizationId, admin.organizationId),
        isNull(inviteLink.revokedAt),
      ),
    )
    .returning({ id: inviteLink.id });
  if (!revoked) return { error: "Link não encontrado ou já revogado." };
  await recordAudit({
    actorUserId: admin.id,
    organizationId: admin.organizationId,
    action: "invite_link.revoke",
    entityType: "invite_link",
    entityId: revoked.id,
  });
  revalidatePath("/admin/convites");
  return { ok: true };
}

async function sendApprovalDecisionEmail(input: {
  organizationId: string;
  to: string;
  approved: boolean;
}): Promise<void> {
  try {
    const [brand] = await getDb()
      .select({
        name: organization.name,
        logoLargeUrl: organization.logoLargeUrl,
        logoSmallUrl: organization.logoSmallUrl,
        faviconUrl: organization.faviconUrl,
      })
      .from(organization)
      .where(eq(organization.id, input.organizationId))
      .limit(1);
    const appUrl = parsePublicEnv().NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
    const brandName = brand?.name ?? "Cântico";
    await sendNoticeEmail({
      to: input.to,
      eyebrow: "Adesões",
      title: input.approved
        ? "Pedido de adesão aprovado"
        : "Pedido de adesão não aprovado",
      message: input.approved
        ? `O teu pedido de adesão a ${brandName} foi aprovado. Já podes entrar com o email e a palavra-passe que definiste.`
        : `O teu pedido de adesão a ${brandName} não foi aprovado.`,
      ctaLabel: input.approved ? "Entrar" : "Abrir o Cântico",
      ctaUrl: `${appUrl}/login`,
      brandName,
      brandLogoUrl:
        brand?.logoLargeUrl ?? brand?.logoSmallUrl ?? brand?.faviconUrl ?? null,
    });
  } catch {
    // O envio de email é best-effort.
  }
}

export async function approvePendingMemberAction(input: {
  pendingId: string;
}): Promise<{ ok?: true; error?: string }> {
  const admin = await requireLeader();
  const parsed = z.object({ pendingId: z.uuid() }).safeParse(input);
  if (!parsed.success) return { error: "Pedido inválido." };
  const db = getDb();
  const [pending] = await db
    .select()
    .from(pendingMember)
    .where(
      and(
        eq(pendingMember.id, parsed.data.pendingId),
        eq(pendingMember.organizationId, admin.organizationId),
      ),
    )
    .limit(1);
  if (!pending) return { error: "Pedido não encontrado." };
  const email = normalizeEmail(pending.email);
  const [existingUser] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, email))
    .limit(1);
  if (existingUser) {
    return { error: "Já existe uma conta para este email." };
  }
  const userId = randomUUID();
  try {
    await db.transaction(async (tx) => {
      await tx.insert(user).values({
        id: userId,
        name: pending.name,
        email,
        emailVerified: true,
        role: "user",
      });
      await tx.insert(account).values({
        id: randomUUID(),
        accountId: userId,
        providerId: "credential",
        userId,
        password: pending.passwordHash,
      });
      await tx
        .insert(organizationMember)
        .values({
          organizationId: pending.organizationId,
          userId,
          role: "member",
        })
        .onConflictDoNothing();
      await tx.delete(pendingMember).where(eq(pendingMember.id, pending.id));
    });
  } catch {
    return { error: "Não foi possível aprovar o membro." };
  }
  await recordAudit({
    actorUserId: admin.id,
    organizationId: admin.organizationId,
    action: "member.approve",
    entityType: "user",
    entityId: userId,
    metadata: { email, source: "invite_link" },
  });
  await sendApprovalDecisionEmail({
    organizationId: admin.organizationId,
    to: pending.email,
    approved: true,
  });
  revalidatePath("/admin/convites");
  revalidatePath("/admin/membros");
  return { ok: true };
}

export async function rejectPendingMemberAction(input: {
  pendingId: string;
}): Promise<{ ok?: true; error?: string }> {
  const admin = await requireLeader();
  const parsed = z.object({ pendingId: z.uuid() }).safeParse(input);
  if (!parsed.success) return { error: "Pedido inválido." };
  const [deleted] = await getDb()
    .delete(pendingMember)
    .where(
      and(
        eq(pendingMember.id, parsed.data.pendingId),
        eq(pendingMember.organizationId, admin.organizationId),
      ),
    )
    .returning({ id: pendingMember.id, email: pendingMember.email });
  if (!deleted) return { error: "Pedido não encontrado." };
  await recordAudit({
    actorUserId: admin.id,
    organizationId: admin.organizationId,
    action: "member.reject",
    entityType: "pending_member",
    entityId: deleted.id,
    metadata: { email: deleted.email, source: "invite_link" },
  });
  await sendApprovalDecisionEmail({
    organizationId: admin.organizationId,
    to: deleted.email,
    approved: false,
  });
  revalidatePath("/admin/convites");
  return { ok: true };
}
