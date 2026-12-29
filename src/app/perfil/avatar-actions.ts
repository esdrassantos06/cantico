"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { validateAvatarConfig, type AvatarConfig } from "@/lib/avatar/config";
import { getDb } from "@/lib/db";
import { userAvatar } from "@/lib/db/schema";
import { recordAudit } from "@/lib/security/audit";
import {
  RATE_LIMIT_RULES,
  consumeRateLimit,
  rateLimitErrorMessage,
} from "@/lib/security/rate-limit";

export type UpdateAvatarResult =
  | { ok: true; config: AvatarConfig; success: string }
  | { ok?: undefined; error: string };

export async function updateAvatarAction(
  input: unknown,
): Promise<UpdateAvatarResult> {
  const currentUser = await requireUser();
  const parsed = validateAvatarConfig(input);
  if (!parsed.ok) return { error: parsed.error };

  const limit = await consumeRateLimit(
    `avatar-update:${currentUser.id}`,
    RATE_LIMIT_RULES.serverAction,
  );
  if (!limit.allowed) {
    return { error: rateLimitErrorMessage(limit.retryAfterSeconds ?? 60) };
  }

  await getDb()
    .insert(userAvatar)
    .values({ userId: currentUser.id, config: parsed.config })
    .onConflictDoUpdate({
      target: userAvatar.userId,
      set: { config: parsed.config, updatedAt: new Date() },
    });

  await recordAudit({
    actorUserId: currentUser.id,
    organizationId: currentUser.organizationId,
    action: "profile.avatar.update",
    entityType: "user_avatar",
    entityId: currentUser.id,
    metadata: {
      instrument: parsed.config.instrument,
      hasHat: parsed.config.hat !== "none",
    },
  });

  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/perfil");
  revalidatePath("/perfil/avatar");
  revalidatePath("/membros", "layout");
  return {
    ok: true,
    config: parsed.config,
    success: "Avatar atualizado.",
  };
}
