"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import { getCurrentUser, requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { organization, organizationMember } from "@/lib/db/schema";
import {
  ACTIVE_ORGANIZATION_COOKIE,
  getUserOrganizations,
} from "@/lib/organizations/context";
import { recordAudit } from "@/lib/security/audit";

export async function getOrganizationSwitcherAction(): Promise<
  | { error: string }
  | {
      activeOrganizationId: string;
      activeOrganizationName: string;
      isSuborganization: boolean;
      role: string;
      enabledModules: string[];
      organizations: {
        id: string;
        name: string;
        kind: string;
        parentId: string | null;
        role: string;
        inherited: boolean;
      }[];
    }
> {
  const currentUser = await getCurrentUser();
  if (!currentUser) return { error: "Sessão inválida." };
  return {
    activeOrganizationId: currentUser.activeOrganizationId,
    activeOrganizationName: currentUser.organizationName,
    isSuborganization: currentUser.isSuborganization,
    role: currentUser.role,
    enabledModules: currentUser.enabledModules,
    organizations: currentUser.organizations.map((item) => ({
      id: item.id,
      name: item.name,
      kind: item.kind,
      parentId: item.parentId,
      role: item.role,
      inherited: item.inherited,
    })),
  };
}

export async function createOrganizationAction(
  formData: FormData,
): Promise<{ ok?: true; error?: string }> {
  const currentUser = await requireUser();
  if (currentUser.role !== "master") {
    return { error: "Só um admin master pode criar organizações." };
  }
  const name = formData.get("name");
  const kind = formData.get("kind");
  const parsed = z
    .object({
      name: z.string().trim().min(2, "Nome muito curto.").max(80),
      kind: z.enum(["church", "band", "other"]),
    })
    .safeParse({
      name: typeof name === "string" ? name : "",
      kind: typeof kind === "string" ? kind : "church",
    });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const db = getDb();
  const [created] = await db
    .insert(organization)
    .values({
      name: parsed.data.name,
      kind: parsed.data.kind,
      createdBy: currentUser.id,
    })
    .returning({ id: organization.id });
  await db
    .insert(organizationMember)
    .values({
      organizationId: created.id,
      userId: currentUser.id,
      role: "admin",
    })
    .onConflictDoNothing();
  await recordAudit({
    actorUserId: currentUser.id,
    organizationId: created.id,
    action: "organization.create",
    entityType: "organization",
    entityId: created.id,
    metadata: { name: parsed.data.name, kind: parsed.data.kind },
  });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function setActiveOrganizationAction(
  organizationId: string,
): Promise<{ ok?: true; error?: string }> {
  const currentUser = await requireUser();
  const parsed = z
    .string()
    .regex(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
      "Organização inválida.",
    )
    .safeParse(organizationId);
  if (!parsed.success) return { error: "Organização inválida." };

  const organizations = await getUserOrganizations(currentUser.id);
  if (!organizations.some((item) => item.id === parsed.data)) {
    return { error: "Não pertence a esta organização." };
  }

  (await cookies()).set(ACTIVE_ORGANIZATION_COOKIE, parsed.data, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  revalidatePath("/", "layout");
  return { ok: true };
}
