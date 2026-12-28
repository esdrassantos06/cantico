"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { invalidateInstallationSettingsCache } from "@/lib/cache";
import {
  INSTALLATION_SETTING_KEYS,
  deleteOrganizationSetting,
  upsertOrganizationSetting,
} from "@/lib/settings/installation";
import { recordAudit } from "@/lib/security/audit";

export async function updateInstallationSettingsAction(
  formData: FormData,
): Promise<{ ok?: true; error?: string }> {
  const admin = await requireAdmin();
  const parsed = z
    .object({
      defaultEventTime: z
        .string()
        .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use o formato HH:MM."),
    })
    .safeParse({ defaultEventTime: formData.get("defaultEventTime") });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }
  await upsertOrganizationSetting(
    admin.organizationId,
    INSTALLATION_SETTING_KEYS.defaultEventTime,
    parsed.data.defaultEventTime,
    "Horário predefinido para novos eventos desta organização.",
  );
  invalidateInstallationSettingsCache();
  revalidatePath("/admin/configuracoes");
  revalidatePath("/eventos/novo");
  await recordAudit({
    actorUserId: admin.id,
    organizationId: admin.organizationId,
    action: "settings.update",
    entityType: "installation_setting",
    entityId: INSTALLATION_SETTING_KEYS.defaultEventTime,
    metadata: { defaultEventTime: parsed.data.defaultEventTime },
  });
  return { ok: true };
}

export async function completeOnboardingAction(): Promise<{
  ok?: true;
  error?: string;
}> {
  const admin = await requireAdmin();
  await upsertOrganizationSetting(
    admin.organizationId,
    INSTALLATION_SETTING_KEYS.onboardingCompletedAt,
    new Date().toISOString(),
    "Data em que o admin concluiu a configuração inicial.",
  );
  await deleteOrganizationSetting(
    admin.organizationId,
    INSTALLATION_SETTING_KEYS.onboardingManual,
  );
  invalidateInstallationSettingsCache();
  revalidatePath("/admin/configuracoes");
  return { ok: true };
}

export async function resetOnboardingAction(): Promise<{
  ok?: true;
  error?: string;
}> {
  const admin = await requireAdmin();
  await deleteOrganizationSetting(
    admin.organizationId,
    INSTALLATION_SETTING_KEYS.onboardingCompletedAt,
  );
  await upsertOrganizationSetting(
    admin.organizationId,
    INSTALLATION_SETTING_KEYS.onboardingManual,
    "1",
    "Impede a conclusão automática depois de reabrir a configuração inicial.",
  );
  invalidateInstallationSettingsCache();
  revalidatePath("/admin/configuracoes");
  return { ok: true };
}
