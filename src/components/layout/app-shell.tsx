import { requireUser } from "@/lib/auth/session";
import { AppShellClient } from "./app-shell-client";

export async function AppShell({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <AppShellClient
      context={{
        userId: user.id,
        activeOrganizationId: user.activeOrganizationId,
        activeOrganizationName: user.organizationName,
        brandName: user.brandName,
        brandLogoUrl: user.brandLogoUrl,
        brandFaviconUrl: user.brandFaviconUrl,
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
