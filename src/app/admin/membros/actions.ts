"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { revalidateEventViews } from "@/lib/cache";
import { getDb } from "@/lib/db";
import { ministry, user, userMinistry } from "@/lib/db/schema";

function field(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export async function createMinistryAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const parsed = z
    .string()
    .min(2, "Nome muito curto.")
    .max(80, "Nome muito longo.")
    .safeParse(field(formData, "name"));
  if (!parsed.success) return;
  await getDb()
    .insert(ministry)
    .values({ name: parsed.data })
    .onConflictDoNothing();
  revalidatePath("/admin/membros");
}

export async function deleteMinistryAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const parsed = z.string().uuid().safeParse(field(formData, "ministryId"));
  if (!parsed.success) return;
  await getDb().delete(ministry).where(eq(ministry.id, parsed.data));
  revalidatePath("/admin/membros");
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

export async function assignMinistryAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const parsed = z
    .object({ userId: z.string().min(1), ministryId: z.string().uuid() })
    .safeParse({
      userId: field(formData, "userId"),
      ministryId: field(formData, "ministryId"),
    });
  if (!parsed.success) return;
  await getDb()
    .insert(userMinistry)
    .values(parsed.data)
    .onConflictDoNothing();
  revalidatePath("/admin/membros");
}

export async function removeMinistryAssignmentAction(
  formData: FormData,
): Promise<void> {
  await requireAdmin();
  const parsed = z
    .object({ userId: z.string().min(1), ministryId: z.string().uuid() })
    .safeParse({
      userId: field(formData, "userId"),
      ministryId: field(formData, "ministryId"),
    });
  if (!parsed.success) return;
  await getDb()
    .delete(userMinistry)
    .where(
      and(
        eq(userMinistry.userId, parsed.data.userId),
        eq(userMinistry.ministryId, parsed.data.ministryId),
      ),
    );
  revalidatePath("/admin/membros");
}
