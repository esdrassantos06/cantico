"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { updateNameSchema } from "@/lib/auth/policy";
import { getDb } from "@/lib/db";
import { user, userInstrumentTag } from "@/lib/db/schema";
import { instrumentTagsSchema } from "@/lib/events/policy";

export async function updateProfileNameAction(
  input: unknown,
): Promise<{ ok?: boolean; error?: string; success?: string }> {
  const currentUser = await requireUser();
  const parsed = updateNameSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  await getDb()
    .update(user)
    .set({ name: parsed.data.name.trim() })
    .where(eq(user.id, currentUser.id));
  revalidatePath("/perfil");
  revalidatePath("/");
  revalidatePath("/eventos");
  revalidatePath("/agenda");
  revalidatePath("/historico");
  return { ok: true, success: "Nome atualizado." };
}

export async function updateInstrumentTagsAction(
  tags: string[],
): Promise<{ ok?: boolean; error?: string }> {
  const currentUser = await requireUser();
  const parsed = instrumentTagsSchema.safeParse(tags);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const db = getDb();
  await db.transaction(async (tx) => {
    await tx
      .delete(userInstrumentTag)
      .where(eq(userInstrumentTag.userId, currentUser.id));
    if (parsed.data.length > 0) {
      await tx.insert(userInstrumentTag).values(
        parsed.data.map((tag) => ({
          userId: currentUser.id,
          tag,
        })),
      );
    }
  });

  revalidatePath("/perfil");
  revalidatePath("/admin/membros");
  return { ok: true };
}
