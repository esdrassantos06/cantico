import { requireUser } from "@/lib/auth/session";
import { getUserAvatar } from "@/lib/avatar/queries";
import { AppShellClient } from "./app-shell-client";

export async function AppShell({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const avatarConfig = await getUserAvatar(user.id);
  return (
    <AppShellClient
      context={{
        userId: user.id,
        avatarConfig,
        activeOrganizationId: user.activeOrganizationId,
        activeOrganizationName: user.organizationName,
        brandName: user.brandName,
        brandLogoSmallUrl: user.brandLogoSmallUrl,
        brandLogoLargeUrl: user.brandLogoLargeUrl,
        brandFaviconUrl: user.brandFaviconUrl,
        brandLogoSmallInvertTheme: user.brandLogoSmallInvertTheme,
        brandLogoLargeInvertTheme: user.brandLogoLargeInvertTheme,
        brandHideName: user.brandHideName,
        activeMinistryType: user.ministryType,
        isSuborganization: user.isSuborganization,
        enabledModules: user.enabledModules,
        role: user.role,
        organizations: user.organizations.map((organization) => ({
          id: organization.id,
          name: organization.name,
          kind: organization.kind,
          parentId: organization.parentId,
          role: organization.role,
          inherited: organization.inherited,
        })),
      }}
    >
      {children}
    </AppShellClient>
  );
}
