"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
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

export async function setUserRoleAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const parsed = z
    .object({ userId: z.string().min(1), role: z.enum(["admin", "user"]) })
    .safeParse({
      userId: field(formData, "userId"),
      role: field(formData, "role"),
    });
  if (!parsed.success) return;
  if (parsed.data.userId === admin.id && parsed.data.role !== "admin") return;

  if (parsed.data.role !== "admin") {
    const otherAdmins = await getDb()
      .select({ id: user.id })
      .from(user)
      .where(and(eq(user.role, "admin"), ne(user.id, parsed.data.userId)));
    if (otherAdmins.length === 0) return;
  }

  await getDb()
    .update(user)
    .set({ role: parsed.data.role })
    .where(eq(user.id, parsed.data.userId));
  revalidatePath("/admin/membros");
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
