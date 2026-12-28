export const ORGANIZATION_MODULES = [
  "home",
  "repertoire",
  "events",
  "rehearsals",
  "agenda",
  "history",
  "notifications",
] as const;

export type OrganizationModule = (typeof ORGANIZATION_MODULES)[number];

export const MODULE_LABELS: Record<OrganizationModule, string> = {
  home: "Início",
  repertoire: "Repertório",
  events: "Eventos",
  rehearsals: "Ensaios",
  agenda: "Agenda",
  history: "Histórico",
  notifications: "Notificações",
};

export const DEFAULT_ORGANIZATION_MODULES: OrganizationModule[] = [
  ...ORGANIZATION_MODULES,
];

export function isOrganizationModule(
  value: unknown,
): value is OrganizationModule {
  return (
    typeof value === "string" &&
    (ORGANIZATION_MODULES as readonly string[]).includes(value)
  );
}

export function normalizeOrganizationModules(
  values: unknown,
): OrganizationModule[] {
  if (!Array.isArray(values)) return [...DEFAULT_ORGANIZATION_MODULES];
  const filtered = values.filter(isOrganizationModule);
  const unique = Array.from(new Set<OrganizationModule>(["home", ...filtered]));
  return ORGANIZATION_MODULES.filter((module) => unique.includes(module));
}
