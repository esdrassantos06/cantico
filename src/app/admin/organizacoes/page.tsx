import { Suspense } from "react";
import type { Metadata } from "next";
import { eq, or } from "drizzle-orm";
import { AppShell } from "@/components/layout/app-shell";
import { OrganizationCreateForm } from "@/components/admin/organization-create-form";
import { OrganizationsSettingsClient } from "@/components/admin/organizations-settings-client";
import { OrganizationContextBanner } from "@/components/admin/organization-context-banner";
import { PageHeader } from "@/components/ui/page-header";
import { EventsPageSkeleton } from "@/components/ui/skeletons";
import { requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { organization } from "@/lib/db/schema";
import { normalizeOrganizationModules } from "@/lib/organizations/modules";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata(
  "Organizações",
  "Configure organizações, suborganizações e os módulos ativos.",
);

async function OrganizationsSettingsContent({
  searchParams,
}: {
  searchParams: Promise<{ organizacao?: string }>;
}) {
  const { organizacao } = await searchParams;
  return <OrganizationsSettingsView initialOpenRootId={organizacao} />;
}

async function OrganizationsSettingsView({
  initialOpenRootId,
}: {
  initialOpenRootId?: string;
}) {
  const admin = await requireAdmin();
  const rows = await getDb()
    .select({
      id: organization.id,
      name: organization.name,
      kind: organization.kind,
      parentId: organization.parentId,
      enabledModules: organization.enabledModules,
    })
    .from(organization)
    .where(
      admin.role === "master"
        ? undefined
        : or(
            eq(organization.id, admin.organizationId),
            eq(organization.parentId, admin.organizationId),
          ),
    );

  const organizations = rows
    .map((row) => ({
      ...row,
      enabledModules: normalizeOrganizationModules(row.enabledModules),
    }))
    .sort((left, right) => {
      const leftRoot = left.parentId === null ? 0 : 1;
      const rightRoot = right.parentId === null ? 0 : 1;
      if (leftRoot !== rightRoot) return leftRoot - rightRoot;
      if (left.parentId === null && left.id === admin.organizationId) return -1;
      if (right.parentId === null && right.id === admin.organizationId)
        return 1;
      return left.name.localeCompare(right.name);
    });

  const roots = organizations.filter((item) => item.parentId === null);
  const managedOrganizationName =
    roots.find((item) => item.id === admin.organizationId)?.name ??
    admin.organizationName;
  const children = organizations.filter((item) => item.parentId !== null);
  const ordered = [
    ...roots.flatMap((root) => [
      root,
      ...children
        .filter((child) => child.parentId === root.id)
        .sort((left, right) => left.name.localeCompare(right.name)),
    ]),
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Organizações e módulos"
        description="Cada igreja, banda ou projeto é uma organização principal. Louvor, Diaconia, Kids e outras áreas são suborganizações dentro dela, com módulos próprios."
      />

      <OrganizationContextBanner
        organizationName={managedOrganizationName}
        contextName={admin.organizationName}
        isSuborganization={admin.isSuborganization}
      />

      {admin.role === "master" ? (
        <section aria-label="Nova organização principal" className="space-y-3">
          <h2 className="section-title">Nova organização principal</h2>
          <div className="surface p-5">
            <OrganizationCreateForm />
          </div>
        </section>
      ) : null}

      <OrganizationsSettingsClient
        organizations={ordered}
        adminRole={admin.role}
        initialOpenRootId={initialOpenRootId}
      />
    </div>
  );
}

export const instant = false;

export default function AdminOrganizationsPage({
  searchParams,
}: {
  searchParams: Promise<{ organizacao?: string }>;
}) {
  return (
    <AppShell>
      <Suspense fallback={<EventsPageSkeleton />}>
        <OrganizationsSettingsContent searchParams={searchParams} />
      </Suspense>
    </AppShell>
  );
}
