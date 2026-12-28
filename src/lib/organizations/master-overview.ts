import {
  normalizeOrganizationModules,
  type OrganizationModule,
} from "@/lib/organizations/modules";

export type MasterOverviewOrganization = {
  id: string;
  name: string;
  kind: string;
  enabledModules: OrganizationModule[];
  members: number;
  suborganizations: { id: string; name: string }[];
};

export function buildMasterOverview(input: {
  organizations: {
    id: string;
    name: string;
    kind: string;
    parentId: string | null;
    enabledModules: unknown;
  }[];
  memberCounts: { organizationId: string; value: number }[];
}): {
  roots: MasterOverviewOrganization[];
  totalSuborganizations: number;
  totalMembers: number;
} {
  const organizations = input.organizations.map((item) => ({
    ...item,
    enabledModules: normalizeOrganizationModules(item.enabledModules),
  }));
  const memberCountByOrganization = new Map(
    input.memberCounts.map((row) => [row.organizationId, row.value]),
  );
  const suborganizations = organizations
    .filter((item) => item.parentId !== null)
    .sort((left, right) => left.name.localeCompare(right.name));
  const roots = organizations
    .filter((item) => item.parentId === null)
    .sort((left, right) => left.name.localeCompare(right.name))
    .map((root) => {
      const children = suborganizations.filter(
        (child) => child.parentId === root.id,
      );
      const members = [root, ...children].reduce(
        (total, item) =>
          total + (memberCountByOrganization.get(item.id) ?? 0),
        0,
      );
      return {
        id: root.id,
        name: root.name,
        kind: root.kind,
        enabledModules: root.enabledModules,
        members,
        suborganizations: children.map((child) => ({
          id: child.id,
          name: child.name,
        })),
      };
    });

  return {
    roots,
    totalSuborganizations: suborganizations.length,
    totalMembers: Array.from(memberCountByOrganization.values()).reduce(
      (total, value) => total + value,
      0,
    ),
  };
}
