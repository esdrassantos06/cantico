import { asc, eq, inArray } from "drizzle-orm";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db";
import { organization, organizationMember, user } from "@/lib/db/schema";
import {
  parseLogoInvertTheme,
  type LogoInvertTheme,
} from "@/lib/brand/logo-invert";
import {
  parseMinistryType,
  type MinistryType,
} from "@/lib/organizations/ministry";
import {
  parseMinistryIconKey,
  type MinistryIconKey,
} from "@/lib/organizations/ministry-icons";
import {
  DEFAULT_ORGANIZATION_MODULES,
  normalizeOrganizationModules,
  type OrganizationModule,
} from "./modules";

export const ACTIVE_ORGANIZATION_COOKIE = "cantico_org";

export const ORGANIZATION_ROLES = [
  "master",
  "admin",
  "leader",
  "minister",
  "member",
] as const;
export type OrganizationRole = (typeof ORGANIZATION_ROLES)[number];

export type OrganizationKind = "church" | "band" | "other" | "suborganization";

export type UserOrganization = {
  id: string;
  name: string;
  kind: OrganizationKind;
  ministryType: MinistryType;
  ministryIcon: MinistryIconKey;
  role: OrganizationRole;
  parentId: string | null;
  rootOrganizationId: string;
  enabledModules: OrganizationModule[];
  inherited: boolean;
};

export type ActiveOrganization = {
  organizationId: string;
  activeOrganizationId: string;
  organizationName: string;
  organizationKind: OrganizationKind;
  ministryType: MinistryType;
  role: OrganizationRole;
  enabledModules: OrganizationModule[];
  isSuborganization: boolean;
  brandName: string;
  brandLogoSmallUrl: string | null;
  brandLogoLargeUrl: string | null;
  brandFaviconUrl: string | null;
  brandLogoSmallInvertTheme: LogoInvertTheme;
  brandLogoLargeInvertTheme: LogoInvertTheme;
  brandHideName: boolean;
  organizations: UserOrganization[];
};

export function isOrganizationRole(value: unknown): value is OrganizationRole {
  return (
    value === "master" ||
    value === "admin" ||
    value === "leader" ||
    value === "minister" ||
    value === "member"
  );
}

const ROLE_WEIGHT: Record<OrganizationRole, number> = {
  master: 5,
  admin: 4,
  leader: 3,
  minister: 2,
  member: 1,
};

function sortOrganizations(
  organizations: UserOrganization[],
): UserOrganization[] {
  return [...organizations].sort((left, right) => {
    const leftRoot = left.parentId === null ? 0 : 1;
    const rightRoot = right.parentId === null ? 0 : 1;
    if (leftRoot !== rightRoot) return leftRoot - rightRoot;
    return left.name.localeCompare(right.name);
  });
}

export async function getUserOrganizations(
  userId: string,
): Promise<UserOrganization[]> {
  const db = getDb();
  const [account] = await db
    .select({ isMasterAdmin: user.isMasterAdmin })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);

  if (account?.isMasterAdmin) {
    const all = await db
      .select({
        id: organization.id,
        name: organization.name,
        kind: organization.kind,
        ministryType: organization.ministryType,
        ministryIcon: organization.ministryIcon,
        parentId: organization.parentId,
        enabledModules: organization.enabledModules,
      })
      .from(organization)
      .orderBy(asc(organization.createdAt), asc(organization.name));
    return sortOrganizations(
      all.map((row) => ({
        id: row.id,
        name: row.name,
        kind: row.kind,
        ministryType: parseMinistryType(row.ministryType),
        ministryIcon: parseMinistryIconKey(row.ministryIcon),
        role: "master" as const,
        parentId: row.parentId,
        rootOrganizationId: row.parentId ?? row.id,
        enabledModules: normalizeOrganizationModules(row.enabledModules),
        inherited: row.parentId !== null,
      })),
    );
  }

  const memberships = await db
    .select({
      id: organization.id,
      name: organization.name,
      kind: organization.kind,
      ministryType: organization.ministryType,
      ministryIcon: organization.ministryIcon,
      parentId: organization.parentId,
      role: organizationMember.role,
      enabledModules: organization.enabledModules,
    })
    .from(organizationMember)
    .innerJoin(
      organization,
      eq(organization.id, organizationMember.organizationId),
    )
    .where(eq(organizationMember.userId, userId));

  const byId = new Map<string, UserOrganization>();
  const roots: UserOrganization[] = [];
  for (const row of memberships) {
    const context: UserOrganization = {
      id: row.id,
      name: row.name,
      kind: row.kind,
      ministryType: parseMinistryType(row.ministryType),
      ministryIcon: parseMinistryIconKey(row.ministryIcon),
      role: isOrganizationRole(row.role) ? row.role : "member",
      parentId: row.parentId,
      rootOrganizationId: row.parentId ?? row.id,
      enabledModules: normalizeOrganizationModules(row.enabledModules),
      inherited: false,
    };
    byId.set(context.id, context);
    if (context.parentId === null) roots.push(context);
  }

  const managedRootIds = roots
    .filter((root) => root.role === "admin" || root.role === "leader")
    .map((root) => root.id);
  if (managedRootIds.length > 0) {
    const children = await db
      .select({
        id: organization.id,
        name: organization.name,
        kind: organization.kind,
        ministryType: organization.ministryType,
        ministryIcon: organization.ministryIcon,
        parentId: organization.parentId,
        enabledModules: organization.enabledModules,
      })
      .from(organization)
      .where(inArray(organization.parentId, managedRootIds));
    for (const child of children) {
      if (!child.parentId) continue;
      const root = roots.find((item) => item.id === child.parentId);
      if (!root) continue;
      const existing = byId.get(child.id);
      if (existing && ROLE_WEIGHT[existing.role] >= ROLE_WEIGHT[root.role]) {
        continue;
      }
      byId.set(child.id, {
        id: child.id,
        name: child.name,
        kind: child.kind,
        ministryType: parseMinistryType(child.ministryType),
        ministryIcon: parseMinistryIconKey(child.ministryIcon),
        role: root.role,
        parentId: child.parentId,
        rootOrganizationId: root.id,
        enabledModules: normalizeOrganizationModules(child.enabledModules),
        inherited: true,
      });
    }
  }

  return sortOrganizations(Array.from(byId.values()));
}

export async function getActiveOrganizationForUser(
  userId: string,
  requestedOrganizationId?: string,
): Promise<ActiveOrganization | null> {
  const organizations = await getUserOrganizations(userId);
  if (organizations.length === 0) return null;

  let cookieOrganizationId: string | undefined;
  if (!requestedOrganizationId) {
    try {
      cookieOrganizationId = (await cookies()).get(
        ACTIVE_ORGANIZATION_COOKIE,
      )?.value;
    } catch {
      cookieOrganizationId = undefined;
    }
  }

  const roots = organizations.filter((item) => item.parentId === null);
  const suborganizations = organizations.filter(
    (item) => item.parentId !== null,
  );
  const isPrivileged = roots.some(
    (item) =>
      item.role === "master" || item.role === "admin" || item.role === "leader",
  );
  const defaultOrganization =
    !isPrivileged && suborganizations.length === 1
      ? suborganizations[0]
      : organizations[0];
  const active =
    organizations.find((item) => item.id === requestedOrganizationId) ??
    organizations.find((item) => item.id === cookieOrganizationId) ??
    defaultOrganization;

  const [brand] = await getDb()
    .select({
      name: organization.name,
      logoSmallUrl: organization.logoSmallUrl,
      logoLargeUrl: organization.logoLargeUrl,
      faviconUrl: organization.faviconUrl,
      logoSmallInvertTheme: organization.logoSmallInvertTheme,
      logoLargeInvertTheme: organization.logoLargeInvertTheme,
      hideBrandName: organization.hideBrandName,
    })
    .from(organization)
    .where(eq(organization.id, active.rootOrganizationId))
    .limit(1);

  return {
    organizationId: active.rootOrganizationId,
    activeOrganizationId: active.id,
    organizationName: active.name,
    brandName: brand?.name ?? active.name,
    brandLogoSmallUrl: brand?.logoSmallUrl ?? null,
    brandLogoLargeUrl: brand?.logoLargeUrl ?? null,
    brandFaviconUrl: brand?.faviconUrl ?? null,
    brandLogoSmallInvertTheme: parseLogoInvertTheme(
      brand?.logoSmallInvertTheme,
    ),
    brandLogoLargeInvertTheme: parseLogoInvertTheme(
      brand?.logoLargeInvertTheme,
    ),
    brandHideName: brand?.hideBrandName ?? false,
    organizationKind: active.kind,
    ministryType: active.ministryType,
    role: active.role,
    enabledModules:
      active.enabledModules.length > 0
        ? active.enabledModules
        : [...DEFAULT_ORGANIZATION_MODULES],
    isSuborganization: active.parentId !== null,
    organizations,
  };
}
