"use server";

import { randomBytes } from "node:crypto";
import { and, eq, gt, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  createInviteSchema,
  INVITE_TTL_MS,
  normalizeEmail,
  type CreateInviteInput,
} from "@/lib/auth/policy";
import { requireLeader } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { invitation, organizationMember, user } from "@/lib/db/schema";
import { legacyRoleToOrganizationRole } from "@/lib/auth/policy";
import { sendInviteEmail } from "@/lib/email/brevo";
import { parsePublicEnv } from "@/lib/env";
import { recordAudit } from "@/lib/security/audit";

export type InviteActionState = { error?: string; success?: string };

export async function createInvitationAction(
  input: CreateInviteInput,
): Promise<InviteActionState> {
  const admin = await requireLeader();
  const parsed = createInviteSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }
  if (
    parsed.data.role === "admin" &&
    admin.role !== "admin" &&
    admin.role !== "master"
  ) {
    return { error: "Só administradores podem convidar administradores." };
  }

  const email = normalizeEmail(parsed.data.email);
  const db = getDb();

  const [existingUser] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, email))
    .limit(1);
  if (existingUser) {
    const [membership] = await db
      .select({ userId: organizationMember.userId })
      .from(organizationMember)
      .where(
        and(
          eq(organizationMember.organizationId, admin.organizationId),
          eq(organizationMember.userId, existingUser.id),
        ),
      )
      .limit(1);
    if (membership) {
      return { error: "Este utilizador já é membro da organização." };
    }
    const role = legacyRoleToOrganizationRole(parsed.data.role);
    await db.insert(organizationMember).values({
      organizationId: admin.organizationId,
      userId: existingUser.id,
      role,
    });
    await db
      .update(user)
      .set({ role: role === "admin" ? "admin" : "user" })
      .where(eq(user.id, existingUser.id));
    await recordAudit({
      actorUserId: admin.id,
      action: "member.add",
      entityType: "user",
      entityId: existingUser.id,
      metadata: { role },
    });
    revalidatePath("/admin/membros");
    revalidatePath("/admin/convites");
    return { success: "Membro adicionado à organização." };
  }

  const [existingInvite] = await db
    .select({ id: invitation.id })
    .from(invitation)
    .where(
      and(
        eq(invitation.organizationId, admin.organizationId),
        eq(invitation.email, email),
        isNull(invitation.acceptedAt),
        gt(invitation.expiresAt, new Date()),
      ),
    )
    .limit(1);
  if (existingInvite) {
    return { error: "Já existe um convite pendente para este email." };
  }

  const token = randomBytes(32).toString("base64url");
  const [created] = await db
    .insert(invitation)
    .values({
      organizationId: admin.organizationId,
      email,
      role: parsed.data.role,
      token,
      invitedBy: admin.id,
      expiresAt: new Date(Date.now() + INVITE_TTL_MS),
    })
    .returning({ id: invitation.id });

  const appUrl = parsePublicEnv().NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  try {
    await sendInviteEmail({
      to: email,
      inviteUrl: `${appUrl}/convite/${token}`,
      role: parsed.data.role,
      invitedByName: admin.name,
      brandName: admin.brandName,
      brandLogoUrl: admin.brandLogoLargeUrl ?? admin.brandLogoSmallUrl,
    });
  } catch {
    await db.delete(invitation).where(eq(invitation.id, created.id));
    return {
      error:
        "Não foi possível enviar o email de convite. Verifique a configuração do Brevo.",
    };
  }

  await recordAudit({
    actorUserId: admin.id,
    action: "invitation.create",
    entityType: "invitation",
    entityId: created.id,
    metadata: { email, role: parsed.data.role },
  });
  revalidatePath("/admin/convites");
  return { success: `Convite enviado para ${email}.` };
}

export async function revokeInvitationAction(
  formData: FormData,
): Promise<{ ok?: true; error?: string }> {
  const admin = await requireLeader();
  const id = formData.get("invitationId");
  const parsed = z.uuid().safeParse(typeof id === "string" ? id.trim() : "");
  if (!parsed.success) return { error: "Convite inválido." };

  const [deleted] = await getDb()
    .delete(invitation)
    .where(
      and(
        eq(invitation.id, parsed.data),
        eq(invitation.organizationId, admin.organizationId),
        isNull(invitation.acceptedAt),
      ),
    )
    .returning({ id: invitation.id });
  if (!deleted) {
    return { error: "Convite não encontrado ou já aceito." };
  }

  await recordAudit({
    actorUserId: admin.id,
    action: "invitation.revoke",
    entityType: "invitation",
    entityId: deleted.id,
  });
  revalidatePath("/admin/convites");
  return { ok: true };
}

export async function clearRecentInvitationsAction(): Promise<{
  ok?: true;
  count?: number;
  error?: string;
}> {
  const admin = await requireLeader();
  const deleted = await getDb()
    .delete(invitation)
    .where(eq(invitation.organizationId, admin.organizationId))
    .returning({ id: invitation.id });
  await recordAudit({
    actorUserId: admin.id,
    organizationId: admin.organizationId,
    action: "invitation.clear",
    entityType: "invitation",
    entityId: null,
    metadata: { count: deleted.length },
  });
  revalidatePath("/admin/convites");
  return { ok: true, count: deleted.length };
}
