import {
  getOrganizationSettings,
  upsertOrganizationSetting,
  deleteOrganizationSetting,
} from "@/lib/settings/installation";

export const HOME_SETTING_KEYS = {
  notice: "home_notice",
  givingOptions: "home_giving_options",
} as const;

export type GivingOption = { method: string; details: string };

export function filterVisibleGivingOptions(
  options: GivingOption[],
): GivingOption[] {
  return options.filter(
    (item) => item.method.trim().length > 0 && item.details.trim().length > 0,
  );
}

export const DEFAULT_GIVING_OPTIONS: GivingOption[] = [
  { method: "PIX", details: "" },
  { method: "Transferência bancária", details: "" },
  { method: "Oferta presencial", details: "" },
];

export async function getHomeSettings(organizationId: string): Promise<{
  notice: string | null;
  givingOptions: GivingOption[];
}> {
  const db = await import("@/lib/db");
  const { installationSetting } = await import("@/lib/db/schema");
  const { eq } = await import("drizzle-orm");
  const rows = await db
    .getDb()
    .select({ key: installationSetting.key, value: installationSetting.value })
    .from(installationSetting)
    .where(eq(installationSetting.organizationId, organizationId));
  const values = new Map(rows.map((row) => [row.key, row.value]));
  const notice = values.get(HOME_SETTING_KEYS.notice)?.trim() || null;
  let givingOptions = DEFAULT_GIVING_OPTIONS;
  const raw = values.get(HOME_SETTING_KEYS.givingOptions);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        givingOptions = parsed
          .filter(
            (item): item is GivingOption =>
              typeof item === "object" &&
              item !== null &&
              typeof (item as { method?: unknown }).method === "string" &&
              typeof (item as { details?: unknown }).details === "string",
          )
          .slice(0, 10)
          .map((item) => ({
            method: item.method.trim(),
            details: item.details.trim(),
          }));
      }
    } catch {
      givingOptions = DEFAULT_GIVING_OPTIONS;
    }
  }
  return { notice, givingOptions };
}

export async function saveHomeNotice(
  organizationId: string,
  notice: string | null,
) {
  if (notice && notice.trim()) {
    await upsertOrganizationSetting(
      organizationId,
      HOME_SETTING_KEYS.notice,
      notice.trim().slice(0, 500),
      "Aviso mostrado na página inicial.",
    );
  } else {
    await deleteOrganizationSetting(organizationId, HOME_SETTING_KEYS.notice);
  }
}

export async function saveGivingOptions(
  organizationId: string,
  options: GivingOption[],
) {
  await upsertOrganizationSetting(
    organizationId,
    HOME_SETTING_KEYS.givingOptions,
    JSON.stringify(options),
    "Opções de dízimos e ofertas mostradas na página inicial.",
  );
}

export { getOrganizationSettings };
