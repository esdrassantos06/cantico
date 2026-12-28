import { and, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { installationSetting } from "@/lib/db/schema";
import { parseServerEnv } from "@/lib/env";

export const INSTALLATION_SETTING_KEYS = {
  defaultEventTime: "default_event_time",
  onboardingCompletedAt: "onboarding_completed_at",
  onboardingManual: "onboarding_manual",
} as const;

export type OrganizationSettings = {
  defaultEventTime: string;
  onboardingCompletedAt: string | null;
  onboardingManual: boolean;
};

export async function getOrganizationSettings(
  organizationId: string,
): Promise<OrganizationSettings> {
  const fallbackTime = parseServerEnv().DEFAULT_EVENT_TIME;
  const rows = await getDb()
    .select({ key: installationSetting.key, value: installationSetting.value })
    .from(installationSetting)
    .where(eq(installationSetting.organizationId, organizationId));
  const values = new Map(rows.map((row) => [row.key, row.value]));
  const configuredTime = values.get(INSTALLATION_SETTING_KEYS.defaultEventTime);
  return {
    defaultEventTime:
      configuredTime && /^([01]\d|2[0-3]):[0-5]\d$/.test(configuredTime)
        ? configuredTime
        : fallbackTime,
    onboardingCompletedAt:
      values.get(INSTALLATION_SETTING_KEYS.onboardingCompletedAt) ?? null,
    onboardingManual:
      values.get(INSTALLATION_SETTING_KEYS.onboardingManual) === "1",
  };
}

export async function upsertOrganizationSetting(
  organizationId: string,
  key: string,
  value: string,
  description?: string,
): Promise<void> {
  await getDb()
    .insert(installationSetting)
    .values({ organizationId, key, value, description })
    .onConflictDoUpdate({
      target: [installationSetting.organizationId, installationSetting.key],
      set: { value, description, updatedAt: new Date() },
    });
}

export async function deleteOrganizationSetting(
  organizationId: string,
  key: string,
): Promise<void> {
  await getDb()
    .delete(installationSetting)
    .where(
      and(
        eq(installationSetting.organizationId, organizationId),
        eq(installationSetting.key, key),
      ),
    );
}
