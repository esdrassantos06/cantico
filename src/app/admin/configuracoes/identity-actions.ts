"use server";

import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { organization } from "@/lib/db/schema";
import { recordAudit } from "@/lib/security/audit";
import { isLogoInvertTheme } from "@/lib/brand/logo-invert";
import {
  validateIdentityImage,
  type IdentityAssetKind,
} from "@/lib/storage/image-validation";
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
  const kind: IdentityAssetKind =
    formData.get("kind") === "favicon" ? "favicon" : "logo";
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Escolha uma imagem." };
  }
  if (!ALLOWED.has(file.type)) {
    return { error: "Use PNG, JPG, WEBP, SVG ou ICO." };
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const imageError = validateIdentityImage({
    kind,
    bytes,
    mimeType: file.type,
  });
  if (imageError) {
    return { error: imageError };
  }
  if (!isObjectStorageConfigured()) {
    return {
      error:
        "Armazenamento de imagens não configurado. Define S3_ENDPOINT, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, S3_BUCKET e S3_REGION.",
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
      body: bytes,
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
    const previousUrl =
      kind === "logo" ? current?.logoUrl : current?.faviconUrl;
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

export async function updateOrganizationLogoInvertAction(
  input: unknown,
): Promise<IdentityActionState> {
  const admin = await requireAdmin();
  const theme =
    input && typeof input === "object" && "theme" in input
      ? (input as { theme?: unknown }).theme
      : undefined;
  if (!isLogoInvertTheme(theme)) {
    return { error: "Escolha um tema válido para inverter a logo." };
  }
  await getDb()
    .update(organization)
    .set({ logoInvertTheme: theme, updatedAt: new Date() })
    .where(eq(organization.id, admin.organizationId));
  await recordAudit({
    actorUserId: admin.id,
    organizationId: admin.organizationId,
    action: "organization.logo_invert.update",
    entityType: "organization",
    entityId: admin.organizationId,
    metadata: { theme },
  });
  revalidatePath("/", "layout");
  revalidatePath("/admin/configuracoes");
  return { ok: true };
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
