"use server";

import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { organization } from "@/lib/db/schema";
import { recordAudit } from "@/lib/security/audit";
import {
  deletePublicObjectByUrl,
  isObjectStorageConfigured,
  uploadPublicObject,
} from "@/lib/storage/object-storage";

export type IdentityActionState = {
  ok?: true;
  error?: string;
};

const ALLOWED = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
  "image/x-icon",
]);

export async function uploadOrganizationIdentityAction(
  formData: FormData,
): Promise<IdentityActionState> {
  const admin = await requireAdmin();
  const kind = formData.get("kind") === "favicon" ? "favicon" : "logo";
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Escolha uma imagem." };
  }
  if (file.size > 1024 * 1024) {
    return { error: "A imagem deve ter no máximo 1 MB." };
  }
  if (!ALLOWED.has(file.type)) {
    return { error: "Use PNG, JPG, WEBP, SVG ou ICO." };
  }
  if (!isObjectStorageConfigured()) {
    return {
      error:
        "Armazenamento de imagens não configurado. Define R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET e R2_PUBLIC_URL.",
    };
  }
  const extension =
    file.type === "image/png"
      ? "png"
      : file.type === "image/jpeg"
        ? "jpg"
        : file.type === "image/webp"
          ? "webp"
          : file.type === "image/svg+xml"
            ? "svg"
            : "ico";
  try {
    const url = await uploadPublicObject({
      key: `organizations/${admin.organizationId}/${kind}-${randomUUID()}.${extension}`,
      body: new Uint8Array(await file.arrayBuffer()),
      contentType: file.type,
    });
    const [current] = await getDb()
      .select({
        logoUrl: organization.logoUrl,
        faviconUrl: organization.faviconUrl,
      })
      .from(organization)
      .where(eq(organization.id, admin.organizationId))
      .limit(1);
    const previousUrl = kind === "logo" ? current?.logoUrl : current?.faviconUrl;
    await getDb()
      .update(organization)
      .set({
        ...(kind === "logo" ? { logoUrl: url } : { faviconUrl: url }),
        updatedAt: new Date(),
      })
      .where(eq(organization.id, admin.organizationId));
    if (previousUrl && previousUrl !== url) {
      await deletePublicObjectByUrl(previousUrl);
    }
    await recordAudit({
      actorUserId: admin.id,
      organizationId: admin.organizationId,
      action: `organization.${kind}.update`,
      entityType: "organization",
      entityId: admin.organizationId,
      metadata: { url },
    });
    revalidatePath("/", "layout");
    revalidatePath("/admin/configuracoes");
    return { ok: true };
  } catch (error) {
    return {
      error:
        error instanceof Error
          ? error.message
          : "Não foi possível enviar a imagem.",
    };
  }
}

export async function clearOrganizationIdentityAction(
  kind: "logo" | "favicon",
): Promise<IdentityActionState> {
  const admin = await requireAdmin();
  const [current] = await getDb()
    .select({
      logoUrl: organization.logoUrl,
      faviconUrl: organization.faviconUrl,
    })
    .from(organization)
    .where(eq(organization.id, admin.organizationId))
    .limit(1);
  const previousUrl = kind === "logo" ? current?.logoUrl : current?.faviconUrl;
  await getDb()
    .update(organization)
    .set({
      ...(kind === "logo" ? { logoUrl: null } : { faviconUrl: null }),
      updatedAt: new Date(),
    })
    .where(eq(organization.id, admin.organizationId));
  await deletePublicObjectByUrl(previousUrl ?? null);
  await recordAudit({
    actorUserId: admin.id,
    organizationId: admin.organizationId,
    action: `organization.${kind}.clear`,
    entityType: "organization",
    entityId: admin.organizationId,
  });
  revalidatePath("/", "layout");
  revalidatePath("/admin/configuracoes");
  return { ok: true };
}
