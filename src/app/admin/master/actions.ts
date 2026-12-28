"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireMaster } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { organization, organizationMember } from "@/lib/db/schema";
import { recordAudit } from "@/lib/security/audit";
import {
  RATE_LIMIT_RULES,
  checkRateLimit,
  rateLimitErrorMessage,
} from "@/lib/security/rate-limit";

export type SetMasterVisibilityResult = {
  ok?: true;
  visible?: boolean;
  error?: string;
};

export async function setMasterOrganizationVisibilityAction(input: {
  organizationId: string;
  visible: boolean;
}): Promise<SetMasterVisibilityResult> {
  const master = await requireMaster();
  const parsed = z
    .object({ organizationId: z.uuid(), visible: z.boolean() })
    .safeParse(input);
  if (!parsed.success) return { error: "Dados inválidos." };

  const limit = await checkRateLimit(
    `master-visibility:${master.id}`,
    RATE_LIMIT_RULES.serverAction,
  );
  if (!limit.allowed) {
    return { error: rateLimitErrorMessage(limit.retryAfterSeconds) };
  }

  const db = getDb();
  const [target] = await db
    .select({ id: organization.id })
    .from(organization)
    .where(
      and(
        eq(organization.id, parsed.data.organizationId),
        isNull(organization.parentId),
      ),
    )
    .limit(1);
  if (!target) return { error: "Organização principal não encontrada." };

  if (parsed.data.visible) {
    await db
      .insert(organizationMember)
      .values({
        organizationId: target.id,
        userId: master.id,
        role: "admin",
      })
      .onConflictDoNothing();
  } else {
    await db
      .delete(organizationMember)
      .where(
        and(
          eq(organizationMember.organizationId, target.id),
          eq(organizationMember.userId, master.id),
        ),
      );
  }

  await recordAudit({
    actorUserId: master.id,
    organizationId: target.id,
    action: "master.visibility_change",
    entityType: "organization",
    entityId: target.id,
    metadata: { visible: parsed.data.visible },
  });
  revalidatePath("/admin/master");
  revalidatePath("/admin/membros");
  return { ok: true, visible: parsed.data.visible };
}
