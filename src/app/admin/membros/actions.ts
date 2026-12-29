"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAuth } from "@/lib/auth/server";
import { requireAdmin } from "@/lib/auth/session";
import { revalidateEventViews } from "@/lib/cache";
import { getDb } from "@/lib/db";
import {
  account,
  organization,
  organizationMember,
  pushSubscription,
  session,
  user,
  userInstrumentTag,
  userSongPreference,
} from "@/lib/db/schema";
import { parsePublicEnv, parseServerEnv } from "@/lib/env";
import { sendNoticeEmail } from "@/lib/email/brevo";
import { isSuborganizationMinistryType } from "@/lib/organizations/ministry";
import { isMinistryIconKey } from "@/lib/organizations/ministry-icons";
import { recordAudit } from "@/lib/security/audit";
import {
  RATE_LIMIT_RULES,
  checkRateLimit,
  rateLimitErrorMessage,
} from "@/lib/security/rate-limit";

function field(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export async function createMinistryAction(
  formData: FormData,
): Promise<{ ok?: true; error?: string }> {
  const admin = await requireAdmin();
  const parsed = z
    .string()
    .min(2, "Nome muito curto.")
    .max(80, "Nome muito longo.")
    .safeParse(field(formData, "name"));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }
  const ministryType = field(formData, "ministryType");
  const ministryIcon = field(formData, "ministryIcon");
  if (!isSuborganizationMinistryType(ministryType)) {
    return { error: "Escolha um tipo de ministério válido." };
  }
  if (!isMinistryIconKey(ministryIcon)) {
    return { error: "Escolha um ícone válido." };
  }
  await getDb().insert(organization).values({
    name: parsed.data,
    kind: "suborganization",
    ministryType,
    ministryIcon,
    parentId: admin.organizationId,
    createdBy: admin.id,
  });
  revalidatePath("/admin/membros");
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteMinistryAction(
  formData: FormData,
): Promise<{ ok?: true; error?: string }> {
  const admin = await requireAdmin();
  const parsed = z.uuid().safeParse(field(formData, "ministryId"));
  if (!parsed.success) return { error: "Ministério inválido." };
  const [deleted] = await getDb()
    .delete(organization)
    .where(
      and(
        eq(organization.id, parsed.data),
        eq(organization.parentId, admin.organizationId),
      ),
    )
    .returning({ id: organization.id });
  if (!deleted) return { error: "Ministério não encontrado." };
  revalidatePath("/admin/membros");
  return { ok: true };
}

export type SetUserRoleResult = {
  ok?: true;
  role?: "master" | "admin" | "leader" | "minister" | "member";
  error?: string;
};

export async function setUserRoleAction(
  formData: FormData,
): Promise<SetUserRoleResult> {
  const admin = await requireAdmin();
  const parsed = z
    .object({
      userId: z.string().min(1),
      role: z.enum(["master", "admin", "leader", "minister", "member"]),
    })
    .safeParse({
      userId: field(formData, "userId"),
      role: field(formData, "role"),
    });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }
  if (parsed.data.role === "master" && admin.role !== "master") {
    return {
      error: "Só um admin master pode atribuir o papel de admin master.",
    };
  }
  if (
    parsed.data.userId === admin.id &&
    parsed.data.role !== "admin" &&
    parsed.data.role !== "master"
  ) {
    return {
      error: "Não é possível remover o seu próprio acesso de administrador.",
    };
  }

  const db = getDb();
  if (
    parsed.data.role !== "admin" &&
    parsed.data.role !== "master" &&
    admin.role !== "master"
  ) {
    const otherAdmins = await db
      .select({ userId: organizationMember.userId })
      .from(organizationMember)
      .where(
        and(
          eq(organizationMember.organizationId, admin.organizationId),
          eq(organizationMember.role, "admin"),
          ne(organizationMember.userId, parsed.data.userId),
        ),
      );
    if (otherAdmins.length === 0) {
      return { error: "É necessário manter pelo menos um administrador." };
    }
  }

  const [updated] = await db
    .update(organizationMember)
    .set({
      role: parsed.data.role === "master" ? "admin" : parsed.data.role,
    })
    .where(
      and(
        eq(organizationMember.organizationId, admin.organizationId),
        eq(organizationMember.userId, parsed.data.userId),
      ),
    )
    .returning({ role: organizationMember.role });
  if (!updated) {
    return { error: "Membro não encontrado." };
  }
  await db
    .update(user)
    .set({
      role:
        parsed.data.role === "admin" || parsed.data.role === "master"
          ? "admin"
          : "user",
      isMasterAdmin: parsed.data.role === "master",
    })
    .where(eq(user.id, parsed.data.userId));
  await recordAudit({
    actorUserId: admin.id,
    action: "member.role_change",
    entityType: "user",
    entityId: parsed.data.userId,
    metadata: { role: parsed.data.role },
  });
  revalidatePath("/admin/membros");
  return {
    ok: true,
    role: parsed.data.role,
  };
}

export type DeleteMemberResult = {
  ok?: true;
  error?: string;
};

export async function deleteMemberAction(
  formData: FormData,
): Promise<DeleteMemberResult> {
  const admin = await requireAdmin();
  const parsed = z
    .object({ userId: z.string().min(1) })
    .safeParse({ userId: field(formData, "userId") });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }
  if (parsed.data.userId === admin.id) {
    return { error: "Não é possível remover a sua própria conta." };
  }

  const db = getDb();
  const [member] = await db
    .select({ name: user.name, email: user.email })
    .from(user)
    .where(eq(user.id, parsed.data.userId))
    .limit(1);
  const [deleted] = await db
    .delete(organizationMember)
    .where(
      and(
        eq(organizationMember.organizationId, admin.organizationId),
        eq(organizationMember.userId, parsed.data.userId),
      ),
    )
    .returning({ userId: organizationMember.userId });
  if (!deleted) {
    return { error: "Membro não encontrado." };
  }

  await recordAudit({
    actorUserId: admin.id,
    action: "member.remove",
    entityType: "user",
    entityId: deleted.userId,
  });
  if (member?.email) {
    try {
      const appUrl = parsePublicEnv().NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
      await sendNoticeEmail({
        to: member.email,
        eyebrow: "Organização",
        title: `Foste removido de ${admin.brandName}`,
        message: `A tua conta foi removida da organização ${admin.brandName}. Se precisares de voltar a aceder, contacta um administrador.`,
        ctaLabel: "Abrir o Cântico",
        ctaUrl: `${appUrl}/login`,
        brandName: admin.brandName,
        brandLogoUrl: admin.brandLogoLargeUrl ?? admin.brandLogoSmallUrl,
      });
    } catch {
      // O envio de email é best-effort.
    }
  }
  revalidatePath("/admin/membros");
  revalidatePath("/admin/convites");
  revalidateEventViews();
  return { ok: true };
}

export async function anonymizeMemberAction(
  formData: FormData,
): Promise<DeleteMemberResult> {
  const admin = await requireAdmin();
  const parsed = z
    .object({
      userId: z.string().min(1),
      confirmation: z.literal("ANONIMIZAR"),
    })
    .safeParse({
      userId: field(formData, "userId"),
      confirmation: field(formData, "confirmation"),
    });
  if (!parsed.success) {
    return {
      error: "Confirme a anonimização escrevendo ANONIMIZAR.",
    };
  }
  if (parsed.data.userId === admin.id) {
    return { error: "Não é possível anonimizar a sua própria conta." };
  }

  const db = getDb();
  const [member] = await db
    .select({ id: user.id, name: user.name, email: user.email })
    .from(user)
    .innerJoin(organizationMember, eq(organizationMember.userId, user.id))
    .where(
      and(
        eq(user.id, parsed.data.userId),
        eq(organizationMember.organizationId, admin.organizationId),
      ),
    )
    .limit(1);
  if (!member) return { error: "Membro não encontrado." };

  await db.transaction(async (tx) => {
    await tx.delete(session).where(eq(session.userId, member.id));
    await tx.delete(account).where(eq(account.userId, member.id));
    await tx
      .delete(pushSubscription)
      .where(eq(pushSubscription.userId, member.id));
    await tx
      .delete(userSongPreference)
      .where(eq(userSongPreference.userId, member.id));
    await tx
      .delete(userInstrumentTag)
      .where(eq(userInstrumentTag.userId, member.id));
    await tx
      .delete(organizationMember)
      .where(eq(organizationMember.userId, member.id));
    await tx
      .update(user)
      .set({
        name: "Membro anonimizado",
        email: `anonimizado-${member.id}@invalid.local`,
        emailVerified: false,
        image: null,
        role: "user",
        isMasterAdmin: false,
      })
      .where(eq(user.id, member.id));
  });

  await recordAudit({
    actorUserId: admin.id,
    action: "member.anonymize",
    entityType: "user",
    entityId: member.id,
  });
  if (member.email) {
    try {
      const appUrl = parsePublicEnv().NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
      await sendNoticeEmail({
        to: member.email,
        eyebrow: "Organização",
        title: `Conta anonimizada em ${admin.brandName}`,
        message: `Os teus dados pessoais foram anonimizados e a conta foi removida de ${admin.brandName}.`,
        ctaLabel: "Abrir o Cântico",
        ctaUrl: `${appUrl}/login`,
        brandName: admin.brandName,
        brandLogoUrl: admin.brandLogoLargeUrl ?? admin.brandLogoSmallUrl,
      });
    } catch {
      // O envio de email é best-effort.
    }
  }
  revalidatePath("/admin/membros");
  revalidatePath("/admin/convites");
  revalidateEventViews();
  return { ok: true };
}

export type SendPasswordResetResult = {
  ok?: true;
  error?: string;
};

export async function sendPasswordResetAction(
  formData: FormData,
): Promise<SendPasswordResetResult> {
  const admin = await requireAdmin();
  const parsed = z
    .object({ userId: z.string().min(1) })
    .safeParse({ userId: field(formData, "userId") });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const [member] = await getDb()
    .select({ email: user.email })
    .from(user)
    .innerJoin(organizationMember, eq(organizationMember.userId, user.id))
    .where(
      and(
        eq(user.id, parsed.data.userId),
        eq(organizationMember.organizationId, admin.organizationId),
      ),
    )
    .limit(1);
  if (!member) {
    return { error: "Membro não encontrado." };
  }

  const rateLimit = await checkRateLimit(
    `password-reset:${member.email}`,
    RATE_LIMIT_RULES.passwordResetEmail,
  );
  if (!rateLimit.allowed) {
    return { error: rateLimitErrorMessage(rateLimit.retryAfterSeconds) };
  }

  const env = parseServerEnv();
  const baseUrl = env.BETTER_AUTH_URL ?? "http://localhost:3000";
  const redirectTo = new URL("/redefinir", baseUrl).toString();

  try {
    await getAuth().api.requestPasswordReset({
      body: { email: member.email, redirectTo },
    });
  } catch {
    return {
      error: "Não foi possível enviar o email de recuperação de palavra-passe.",
    };
  }

  return { ok: true };
}

export async function assignMinistryAction(
  formData: FormData,
): Promise<{ ok?: true; error?: string }> {
  const admin = await requireAdmin();
  const parsed = z
    .object({ userId: z.string().min(1), ministryId: z.uuid() })
    .safeParse({
      userId: field(formData, "userId"),
      ministryId: field(formData, "ministryId"),
    });
  if (!parsed.success) return { error: "Dados inválidos." };
  const db = getDb();
  const [suborganization] = await db
    .select({ id: organization.id })
    .from(organization)
    .where(
      and(
        eq(organization.id, parsed.data.ministryId),
        eq(organization.parentId, admin.organizationId),
      ),
    )
    .limit(1);
  if (!suborganization) return { error: "Ministério não encontrado." };
  const [member] = await db
    .select({ userId: organizationMember.userId })
    .from(organizationMember)
    .where(
      and(
        eq(organizationMember.organizationId, admin.organizationId),
        eq(organizationMember.userId, parsed.data.userId),
      ),
    )
    .limit(1);
  if (!member) {
    const [master] = await db
      .select({ id: user.id })
      .from(user)
      .where(and(eq(user.id, parsed.data.userId), eq(user.isMasterAdmin, true)))
      .limit(1);
    if (!master) return { error: "Membro não encontrado." };
  }
  await db
    .insert(organizationMember)
    .values({
      organizationId: parsed.data.ministryId,
      userId: parsed.data.userId,
      role: "member",
    })
    .onConflictDoNothing();
  revalidatePath("/admin/membros");
  return { ok: true };
}

export async function removeMinistryAssignmentAction(
  formData: FormData,
): Promise<{ ok?: true; error?: string }> {
  const admin = await requireAdmin();
  const parsed = z
    .object({ userId: z.string().min(1), ministryId: z.uuid() })
    .safeParse({
      userId: field(formData, "userId"),
      ministryId: field(formData, "ministryId"),
    });
  if (!parsed.success) return { error: "Dados inválidos." };
  const [suborganization] = await getDb()
    .select({ id: organization.id })
    .from(organization)
    .where(
      and(
        eq(organization.id, parsed.data.ministryId),
        eq(organization.parentId, admin.organizationId),
      ),
    )
    .limit(1);
  if (!suborganization) return { error: "Ministério não encontrado." };
  await getDb()
    .delete(organizationMember)
    .where(
      and(
        eq(organizationMember.organizationId, parsed.data.ministryId),
        eq(organizationMember.userId, parsed.data.userId),
      ),
    );
  revalidatePath("/admin/membros");
  return { ok: true };
}
