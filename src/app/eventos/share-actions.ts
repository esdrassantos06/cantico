"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireLeader } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { event, eventShare } from "@/lib/db/schema";
import { parsePublicEnv } from "@/lib/env";
import { recordAudit } from "@/lib/security/audit";
import {
  generateShareToken,
  hashShareToken,
  publicEventPath,
} from "@/lib/sharing/policy";
import { buildShareQrSvg } from "@/lib/sharing/qr";

const eventIdSchema = z.uuid();

export async function createEventShareAction(
  eventId: string,
): Promise<{
  ok?: boolean;
  token?: string;
  shareUrl?: string;
  qrSvg?: string;
  error?: string;
}> {
  const admin = await requireLeader();
  const parsed = eventIdSchema.safeParse(eventId);
  if (!parsed.success) return { error: "Evento inválido." };

  const db = getDb();
  const [found] = await db
    .select({ id: event.id, status: event.status })
    .from(event)
    .where(
      and(
        eq(event.id, parsed.data),
        eq(event.organizationId, admin.organizationId),
      ),
    )
    .limit(1);
  if (!found) return { error: "Evento não encontrado." };
  if (found.status !== "finalized") {
    return { error: "Finalize a escala antes de criar o link público." };
  }

  let token = "";
  let shareId = "";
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
    const [created] = await tx
      .insert(eventShare)
      .values({
        eventId: parsed.data,
        tokenHash: hashShareToken(token),
        createdBy: admin.id,
      })
      .returning({ id: eventShare.id });
    shareId = created.id;
  });

  const appUrl = parsePublicEnv().NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  const shareUrl = `${appUrl}${publicEventPath(token)}`;
  let qrSvg: string | undefined;
  try {
    qrSvg = await buildShareQrSvg(shareUrl);
  } catch {
    qrSvg = undefined;
  }

  await recordAudit({
    actorUserId: admin.id,
    action: "event_share.create",
    entityType: "event_share",
    entityId: shareId,
    metadata: { eventId: parsed.data },
  });
  revalidatePath(`/eventos/${parsed.data}`);
  return { ok: true, token, shareUrl, qrSvg };
}

export async function revokeEventShareAction(
  eventId: string,
): Promise<{ ok?: true; error?: string }> {
  const admin = await requireLeader();
  const parsed = eventIdSchema.safeParse(eventId);
  if (!parsed.success) return { error: "Evento inválido." };

  const [eventInOrganization] = await getDb()
    .select({ id: event.id })
    .from(event)
    .where(
      and(
        eq(event.id, parsed.data),
        eq(event.organizationId, admin.organizationId),
      ),
    )
    .limit(1);
  if (!eventInOrganization) return { error: "Evento não encontrado." };

  const revoked = await getDb()
    .update(eventShare)
    .set({ revokedAt: new Date() })
    .where(
      and(eq(eventShare.eventId, parsed.data), isNull(eventShare.revokedAt)),
    )
    .returning({ id: eventShare.id });
  if (revoked.length === 0) {
    return { error: "Não existe link público ativo para este evento." };
  }

  await recordAudit({
    actorUserId: admin.id,
    action: "event_share.revoke",
    entityType: "event_share",
    entityId: revoked[0].id,
    metadata: { eventId: parsed.data },
  });
  revalidatePath(`/eventos/${parsed.data}`);
  return { ok: true };
}
