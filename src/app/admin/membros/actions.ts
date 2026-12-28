"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAuth } from "@/lib/auth/server";
import { requireAdmin } from "@/lib/auth/session";
import { revalidateEventViews } from "@/lib/cache";
import { getDb } from "@/lib/db";
import { ministry, user, userMinistry } from "@/lib/db/schema";
import { parseServerEnv } from "@/lib/env";
import {
  RATE_LIMIT_RULES,
  checkRateLimit,
  rateLimitErrorMessage,
} from "@/lib/security/rate-limit";

function field(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export type MinistryActionResult = {
  ok?: true;
  error?: string;
};

export async function createMinistryAction(
  formData: FormData,
): Promise<MinistryActionResult> {
  await requireAdmin();
  const parsed = z
    .string()
    .min(2, "Nome muito curto.")
    .max(80, "Nome muito longo.")
    .safeParse(field(formData, "name"));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Nome inválido." };
  }
  const [created] = await getDb()
    .insert(ministry)
    .values({ name: parsed.data })
    .onConflictDoNothing()
    .returning({ id: ministry.id });
  if (!created) return { error: "Já existe um ministério com esse nome." };
  revalidatePath("/admin/membros");
  return { ok: true };
}

export async function deleteMinistryAction(
  formData: FormData,
): Promise<MinistryActionResult> {
  await requireAdmin();
  const parsed = z.uuid().safeParse(field(formData, "ministryId"));
  if (!parsed.success) return { error: "Ministério inválido." };
  await getDb().delete(ministry).where(eq(ministry.id, parsed.data));
  revalidatePath("/admin/membros");
  return { ok: true };
}

export type SetUserRoleResult = {
  ok?: true;
  role?: "admin" | "user";
  error?: string;
};

export async function setUserRoleAction(
  formData: FormData,
): Promise<SetUserRoleResult> {
  const admin = await requireAdmin();
  const parsed = z
    .object({ userId: z.string().min(1), role: z.enum(["admin", "user"]) })
    .safeParse({
      userId: field(formData, "userId"),
      role: field(formData, "role"),
    });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }
  if (parsed.data.userId === admin.id && parsed.data.role !== "admin") {
    return {
      error:
        "Não é possível remover o seu próprio acesso de administrador.",
    };
  }

  const db = getDb();
  if (parsed.data.role !== "admin") {
    const otherAdmins = await db
      .select({ id: user.id })
      .from(user)
      .where(and(eq(user.role, "admin"), ne(user.id, parsed.data.userId)));
    if (otherAdmins.length === 0) {
      return { error: "É necessário manter pelo menos um administrador." };
    }
  }

  const [updated] = await db
    .update(user)
    .set({ role: parsed.data.role })
    .where(eq(user.id, parsed.data.userId))
    .returning({ role: user.role });
  if (!updated) {
    return { error: "Membro não encontrado." };
  }
  revalidatePath("/admin/membros");
  return {
    ok: true,
    role: updated.role === "admin" ? "admin" : "user",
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
    return { error: "Não é possível apagar a sua própria conta." };
  }

  const [deleted] = await getDb()
    .delete(user)
    .where(eq(user.id, parsed.data.userId))
    .returning({ id: user.id });
  if (!deleted) {
    return { error: "Membro não encontrado." };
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
  await requireAdmin();
  const parsed = z
    .object({ userId: z.string().min(1) })
    .safeParse({ userId: field(formData, "userId") });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const [member] = await getDb()
    .select({ email: user.email })
    .from(user)
    .where(eq(user.id, parsed.data.userId))
    .limit(1);
  if (!member) {
    return { error: "Membro não encontrado." };
  }

  const rateLimit = checkRateLimit(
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
      error: "Não foi possível enviar o email de recuperação de senha.",
    };
  }

  return { ok: true };
}

export async function assignMinistryAction(
  formData: FormData,
): Promise<MinistryActionResult> {
  await requireAdmin();
  const parsed = z
    .object({ userId: z.string().min(1), ministryId: z.uuid() })
    .safeParse({
      userId: field(formData, "userId"),
      ministryId: field(formData, "ministryId"),
    });
  if (!parsed.success) return { error: "Dados inválidos." };
  await getDb()
    .insert(userMinistry)
    .values(parsed.data)
    .onConflictDoNothing();
  revalidatePath("/admin/membros");
  return { ok: true };
}

export async function removeMinistryAssignmentAction(
  formData: FormData,
): Promise<MinistryActionResult> {
  await requireAdmin();
  const parsed = z
    .object({ userId: z.string().min(1), ministryId: z.uuid() })
    .safeParse({
      userId: field(formData, "userId"),
      ministryId: field(formData, "ministryId"),
    });
  if (!parsed.success) return { error: "Dados inválidos." };
  await getDb()
    .delete(userMinistry)
    .where(
      and(
        eq(userMinistry.userId, parsed.data.userId),
        eq(userMinistry.ministryId, parsed.data.ministryId),
      ),
    );
  revalidatePath("/admin/membros");
  return { ok: true };
}
