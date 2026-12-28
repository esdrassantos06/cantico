"use server";

import { eq, isNull } from "drizzle-orm";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { organization } from "@/lib/db/schema";
import {
  isSuborganizationMinistryType,
  parseMinistryType,
} from "@/lib/organizations/ministry";
import {
  isMinistryIconKey,
  parseMinistryIconKey,
} from "@/lib/organizations/ministry-icons";
import { normalizeOrganizationModules } from "@/lib/organizations/modules";
import { recordAudit } from "@/lib/security/audit";

export async function updateOrganizationAction(
  formData: FormData,
): Promise<{ ok?: true; error?: string }> {
  const admin = await requireAdmin();
  const idValue = formData.get("organizationId");
  const nameValue = formData.get("name");
  const kindValue = formData.get("kind");
  const ministryTypeValue = formData.get("ministryType");
  const ministryIconValue = formData.get("ministryIcon");
  const parsed = z
    .object({
      organizationId: z
        .string()
        .regex(
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
          "Organização inválida.",
        ),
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
      ministryType: organization.ministryType,
      ministryIcon: organization.ministryIcon,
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

  let ministryType = parseMinistryType(target.ministryType);
  let ministryIcon = parseMinistryIconKey(target.ministryIcon);
  if (target.parentId) {
    if (!isSuborganizationMinistryType(ministryTypeValue)) {
      return { error: "Escolha um tipo de ministério válido." };
    }
    if (!isMinistryIconKey(ministryIconValue)) {
      return { error: "Escolha um ícone válido." };
    }
    ministryType = ministryTypeValue;
    ministryIcon = ministryIconValue;
  } else {
    ministryType = "none";
  }

  await db
    .update(organization)
    .set({
      name: parsed.data.name,
      kind,
      ministryType,
      ministryIcon,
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
    metadata: {
      name: parsed.data.name,
      kind,
      ministryType,
      ministryIcon,
      enabledModules,
    },
  });
  revalidatePath("/", "layout");
  revalidatePath("/admin/organizacoes");
  return { ok: true };
}

export async function deleteOrganizationAction(input: {
  organizationId: string;
}): Promise<{ ok?: true; contextChanged?: boolean; error?: string }> {
  const admin = await requireAdmin();
  const parsed = z
    .object({
      organizationId: z
        .string()
        .regex(
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
          "Organização inválida.",
        ),
    })
    .safeParse(input);
  if (!parsed.success) return { error: "Organização inválida." };

  const db = getDb();
  const [target] = await db
    .select({
      id: organization.id,
      name: organization.name,
      parentId: organization.parentId,
    })
    .from(organization)
    .where(eq(organization.id, parsed.data.organizationId))
    .limit(1);
  if (!target) return { error: "Organização não encontrada." };

  if (target.parentId === null) {
    if (admin.role !== "master") {
      return {
        error: "Só um admin master pode apagar uma organização principal.",
      };
    }
    const roots = await db
      .select({ id: organization.id })
      .from(organization)
      .where(isNull(organization.parentId));
    if (roots.length <= 1) {
      return { error: "Não é possível apagar a última organização principal." };
    }
  } else if (
    admin.role !== "master" &&
    target.parentId !== admin.organizationId
  ) {
    return { error: "Sem permissão para apagar esta organização." };
  }

  const contextChanged =
    target.id === admin.activeOrganizationId ||
    target.id === admin.organizationId;
  await db.delete(organization).where(eq(organization.id, target.id));

  if (target.id !== admin.organizationId) {
    await recordAudit({
      actorUserId: admin.id,
      organizationId: admin.organizationId,
      action: "organization.delete",
      entityType: "organization",
      entityId: target.id,
      metadata: { name: target.name },
    });
  }
  if (contextChanged) {
    (await cookies()).delete("cantico_org");
  }
  revalidatePath("/", "layout");
  revalidatePath("/admin/organizacoes");
  return { ok: true, contextChanged };
}
