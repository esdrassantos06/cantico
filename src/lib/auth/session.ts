import { cacheLife } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "./server";
import { isUserRole, type UserRole } from "./policy";
import {
  getActiveOrganizationForUser,
  type OrganizationKind,
  type UserOrganization,
} from "@/lib/organizations/context";
import type { OrganizationModule } from "@/lib/organizations/modules";
import { canUseWorshipTools } from "@/lib/organizations/ministry";
import type { LogoInvertTheme } from "@/lib/brand/logo-invert";
import type { MinistryType } from "@/lib/organizations/ministry";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  organizationId: string;
  activeOrganizationId: string;
  organizationName: string;
  organizationKind: OrganizationKind;
  ministryType: MinistryType;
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

export async function getCurrentUser(): Promise<CurrentUser | null> {
  "use cache: private";
  cacheLife("minutes");

  const session = await getAuth().api.getSession({
    headers: await headers(),
  });
  if (!session) return null;

  const activeOrganization = await getActiveOrganizationForUser(
    session.user.id,
  );
  if (!activeOrganization) return null;

  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    role: activeOrganization.role,
    organizationId: activeOrganization.organizationId,
    activeOrganizationId: activeOrganization.activeOrganizationId,
    organizationName: activeOrganization.organizationName,
    organizationKind: activeOrganization.organizationKind,
    ministryType: activeOrganization.ministryType,
    enabledModules: activeOrganization.enabledModules,
    isSuborganization: activeOrganization.isSuborganization,
    brandName: activeOrganization.brandName,
    brandLogoSmallUrl: activeOrganization.brandLogoSmallUrl,
    brandLogoLargeUrl: activeOrganization.brandLogoLargeUrl,
    brandFaviconUrl: activeOrganization.brandFaviconUrl,
    brandLogoSmallInvertTheme: activeOrganization.brandLogoSmallInvertTheme,
    brandLogoLargeInvertTheme: activeOrganization.brandLogoLargeInvertTheme,
    brandHideName: activeOrganization.brandHideName,
    organizations: activeOrganization.organizations,
  };
}

export async function requireModule(
  module: OrganizationModule,
): Promise<CurrentUser> {
  const user = await requireUser();
  if (!user.enabledModules.includes(module)) redirect("/");
  return user;
}

export async function requireWorshipModule(
  module: OrganizationModule,
): Promise<CurrentUser> {
  const user = await requireModule(module);
  if (!canUseWorshipTools(user)) redirect("/");
  return user;
}

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.role !== "master" && user.role !== "admin") redirect("/");
  return user;
}

export async function requireMaster(): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.role !== "master") redirect("/");
  return user;
}

export async function requireLeader(): Promise<CurrentUser> {
  const user = await requireUser();
  if (
    user.role !== "master" &&
    user.role !== "admin" &&
    user.role !== "leader"
  ) {
    redirect("/");
  }
  return user;
}

export function canManageOrganization(user: { role: UserRole }): boolean {
  return (
    user.role === "master" || user.role === "admin" || user.role === "leader"
  );
}

export function canAdministerOrganization(user: { role: UserRole }): boolean {
  return user.role === "master" || user.role === "admin";
}

export { isUserRole };
