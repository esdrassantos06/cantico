"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { event, eventShare } from "@/lib/db/schema";
import { generateShareToken } from "@/lib/sharing/policy";

const eventIdSchema = z.uuid();

function textField(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export async function createEventShareAction(
  eventId: string,
): Promise<{ ok?: boolean; token?: string; error?: string }> {
  const admin = await requireAdmin();
  const parsed = eventIdSchema.safeParse(eventId);
  if (!parsed.success) return { error: "Evento inválido." };

  const db = getDb();
  const [found] = await db
    .select({ id: event.id, status: event.status })
    .from(event)
    .where(eq(event.id, parsed.data))
    .limit(1);
  if (!found) return { error: "Evento não encontrado." };
  if (found.status !== "finalized") {
    return { error: "Finalize a escala antes de criar o link público." };
  }

  let token = "";
  await db.transaction(async (tx) => {
    await tx
      .update(eventShare)
      .set({ revokedAt: new Date() })
      .where(
        and(
          eq(eventShare.eventId, parsed.data),
          isNull(eventShare.revokedAt),
        ),
      );
    token = generateShareToken();
    await tx.insert(eventShare).values({
      eventId: parsed.data,
      token,
      createdBy: admin.id,
    });
  });

  revalidatePath(`/eventos/${parsed.data}`);
  return { ok: true, token };
}

export async function createEventShareFormAction(
  formData: FormData,
): Promise<void> {
  await createEventShareAction(textField(formData, "eventId"));
}

export async function revokeEventShareFormAction(
  formData: FormData,
): Promise<void> {
  await requireAdmin();
  const eventId = textField(formData, "eventId");
  const parsed = eventIdSchema.safeParse(eventId);
  if (!parsed.success) return;

  await getDb()
    .update(eventShare)
    .set({ revokedAt: new Date() })
    .where(
      and(
        eq(eventShare.eventId, parsed.data),
        isNull(eventShare.revokedAt),
      ),
    );
  revalidatePath(`/eventos/${parsed.data}`);
}
