import type { OrganizationKind, OrganizationRole } from "./context";

export const ORGANIZATION_ROLE_LABELS: Record<OrganizationRole, string> = {
  master: "Admin master",
  admin: "Administrador",
  leader: "Líder",
  minister: "Ministro",
  member: "Membro",
};

export const ORGANIZATION_KIND_LABELS: Record<OrganizationKind, string> = {
  church: "Igreja",
  band: "Banda",
  other: "Projeto",
  suborganization: "Suborganização",
};

export function organizationAccessLabel(input: {
  role: string;
  inherited?: boolean;
}): string {
  if (input.role === "master") return "Acesso global";
  if (input.inherited) return "Herdado da organização principal";
  return "Papel neste contexto";
}
