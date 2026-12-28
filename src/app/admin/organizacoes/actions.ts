"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { organization } from "@/lib/db/schema";
import { normalizeOrganizationModules } from "@/lib/organizations/modules";
import { recordAudit } from "@/lib/security/audit";

export async function updateOrganizationAction(
  formData: FormData,
): Promise<{ ok?: true; error?: string }> {
  const admin = await requireAdmin();
  const idValue = formData.get("organizationId");
  const nameValue = formData.get("name");
  const kindValue = formData.get("kind");
  const parsed = z
    .object({
      organizationId: z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, "Organização inválida."),
      name: z.string().trim().min(2, "Nome muito curto.").max(80),
      kind: z
        .enum(["church", "band", "other", "suborganization"])
        .default("suborganization"),
    })
    .safeParse({
      organizationId: typeof idValue === "string" ? idValue : "",
      name: typeof nameValue === "string" ? nameValue : "",
      kind: typeof kindValue === "string" ? kindValue : "suborganization",
    });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const db = getDb();
  const [target] = await db
    .select({
      id: organization.id,
      parentId: organization.parentId,
      kind: organization.kind,
      enabledModules: organization.enabledModules,
    })
    .from(organization)
    .where(eq(organization.id, parsed.data.organizationId))
    .limit(1);
  if (!target) return { error: "Organização não encontrada." };

  const allowed =
    admin.role === "master" ||
    target.id === admin.organizationId ||
    target.parentId === admin.organizationId;
  if (!allowed) {
    return { error: "Sem permissão para alterar esta organização." };
  }

  const kind = target.parentId
    ? "suborganization"
    : parsed.data.kind === "suborganization"
      ? "church"
      : parsed.data.kind;
  const enabledModules = target.parentId
    ? normalizeOrganizationModules(formData.getAll("modules").map(String))
    : normalizeOrganizationModules(target.enabledModules);

  await db
    .update(organization)
    .set({
      name: parsed.data.name,
      kind,
      enabledModules,
      updatedAt: new Date(),
    })
    .where(eq(organization.id, target.id));

  await recordAudit({
    actorUserId: admin.id,
    organizationId: admin.organizationId,
    action: "organization.update",
    entityType: "organization",
    entityId: target.id,
    metadata: { name: parsed.data.name, kind, enabledModules },
  });
  revalidatePath("/", "layout");
  revalidatePath("/admin/organizacoes");
  return { ok: true };
}
