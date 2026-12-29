"use server";

import { and, eq, isNull, lte, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { notificationJob, pushSubscription } from "@/lib/db/schema";

const subscriptionSchema = z.object({
  endpoint: z.url().max(2048),
  keys: z.object({
    p256dh: z.string().min(16).max(512),
    auth: z.string().min(8).max(512),
  }),
  deviceLabel: z.string().max(80).optional(),
});

export async function savePushSubscriptionAction(
  input: unknown,
): Promise<{ ok?: boolean; error?: string; subscriptionId?: string }> {
  const currentUser = await requireUser();
  const parsed = subscriptionSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const requestHeaders = await headers();
  const userAgent = requestHeaders.get("user-agent")?.slice(0, 500) ?? null;
  const db = getDb();
  const [row] = await db
    .insert(pushSubscription)
    .values({
      userId: currentUser.id,
      endpoint: parsed.data.endpoint,
      p256dh: parsed.data.keys.p256dh,
      auth: parsed.data.keys.auth,
      deviceLabel: parsed.data.deviceLabel?.trim() || null,
      userAgent,
      lastUsedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: pushSubscription.endpoint,
      set: {
        userId: currentUser.id,
        p256dh: parsed.data.keys.p256dh,
        auth: parsed.data.keys.auth,
        deviceLabel: parsed.data.deviceLabel?.trim() || null,
        userAgent,
        revokedAt: null,
        lastUsedAt: new Date(),
        updatedAt: new Date(),
      },
    })
    .returning({ id: pushSubscription.id });

  revalidatePath("/notificacoes");
  return { ok: true, subscriptionId: row?.id };
}

export async function removePushSubscriptionByEndpointAction(
  endpoint: string,
): Promise<{ ok?: boolean; error?: string }> {
  const currentUser = await requireUser();
  const parsed = z.url().max(2048).safeParse(endpoint);
  if (!parsed.success) return { error: "Endpoint inválido." };

  await getDb()
    .update(pushSubscription)
    .set({ revokedAt: new Date(), updatedAt: new Date() })
    .where(
      and(
        eq(pushSubscription.userId, currentUser.id),
        eq(pushSubscription.endpoint, parsed.data),
        isNull(pushSubscription.revokedAt),
      ),
    );
  revalidatePath("/notificacoes");
  return { ok: true };
}

export async function removePushSubscriptionAction(
  subscriptionId: string,
): Promise<{ ok?: boolean; error?: string }> {
  const currentUser = await requireUser();
  const parsed = z.uuid().safeParse(subscriptionId);
  if (!parsed.success) return { error: "Inscrição inválida." };

  await getDb()
    .update(pushSubscription)
    .set({ revokedAt: new Date(), updatedAt: new Date() })
    .where(
      and(
        eq(pushSubscription.id, parsed.data),
        eq(pushSubscription.userId, currentUser.id),
        isNull(pushSubscription.revokedAt),
      ),
    );
  revalidatePath("/notificacoes");
  return { ok: true };
}

export async function markNotificationReadAction(
  notificationId: string,
): Promise<{ ok?: boolean; error?: string }> {
  const currentUser = await requireUser();
  const parsed = z.uuid().safeParse(notificationId);
  if (!parsed.success) return { error: "Notificação inválida." };
  await getDb()
    .update(notificationJob)
    .set({ readAt: new Date(), updatedAt: new Date() })
    .where(
      and(
        eq(notificationJob.id, parsed.data),
        eq(notificationJob.userId, currentUser.id),
        isNull(notificationJob.readAt),
      ),
    );
  revalidatePath("/notificacoes");
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function markNotificationUnreadAction(
  notificationId: string,
): Promise<{ ok?: boolean; error?: string }> {
  const currentUser = await requireUser();
  const parsed = z.uuid().safeParse(notificationId);
  if (!parsed.success) return { error: "Notificação inválida." };
  await getDb()
    .update(notificationJob)
    .set({ readAt: null, updatedAt: new Date() })
    .where(
      and(
        eq(notificationJob.id, parsed.data),
        eq(notificationJob.userId, currentUser.id),
      ),
    );
  revalidatePath("/notificacoes");
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteNotificationAction(
  notificationId: string,
): Promise<{ ok?: boolean; error?: string }> {
  const currentUser = await requireUser();
  const parsed = z.uuid().safeParse(notificationId);
  if (!parsed.success) return { error: "Notificação inválida." };
  await getDb()
    .delete(notificationJob)
    .where(
      and(
        eq(notificationJob.id, parsed.data),
        eq(notificationJob.userId, currentUser.id),
      ),
    );
  revalidatePath("/notificacoes");
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function clearAllNotificationsAction(): Promise<{
  ok?: boolean;
  error?: string;
}> {
  const currentUser = await requireUser();
  await getDb()
    .delete(notificationJob)
    .where(
      and(
        eq(notificationJob.userId, currentUser.id),
        lte(notificationJob.scheduledAt, new Date()),
        ne(notificationJob.status, "cancelled"),
      ),
    );
  revalidatePath("/notificacoes");
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function markAllNotificationsUnreadAction(): Promise<{
  ok?: boolean;
  error?: string;
}> {
  const currentUser = await requireUser();
  await getDb()
    .update(notificationJob)
    .set({ readAt: null, updatedAt: new Date() })
    .where(
      and(
        eq(notificationJob.userId, currentUser.id),
        lte(notificationJob.scheduledAt, new Date()),
        ne(notificationJob.status, "cancelled"),
      ),
    );
  revalidatePath("/notificacoes");
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function markAllNotificationsReadAction(): Promise<{
  ok?: boolean;
  error?: string;
}> {
  const currentUser = await requireUser();
  await getDb()
    .update(notificationJob)
    .set({ readAt: new Date(), updatedAt: new Date() })
    .where(
      and(
        eq(notificationJob.userId, currentUser.id),
        isNull(notificationJob.readAt),
        lte(notificationJob.scheduledAt, new Date()),
        ne(notificationJob.status, "cancelled"),
      ),
    );
  revalidatePath("/notificacoes");
  revalidatePath("/", "layout");
  return { ok: true };
}
