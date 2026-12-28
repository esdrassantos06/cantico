import { Suspense } from "react";
import type { Metadata } from "next";
import { eq, or } from "drizzle-orm";
import { AppShell } from "@/components/layout/app-shell";
import { OrganizationCreateForm } from "@/components/admin/organization-create-form";
import { OrganizationSettingsForm } from "@/components/admin/organization-settings-form";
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

async function OrganizationsSettingsContent() {
  return <OrganizationsSettingsView />;
}

async function OrganizationsSettingsView() {
  const admin = await requireAdmin();
  const rows = await getDb()
    .select({
      id: organization.id,
      name: organization.name,
      kind: organization.kind,
      parentId: organization.parentId,
      enabledModules: organization.enabledModules,
      createdAt: organization.createdAt,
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
      if (right.parentId === null && right.id === admin.organizationId) return 1;
      return left.name.localeCompare(right.name);
    });

  return (
    <div className="space-y-8">
      <PageHeader
        title="Organizações e módulos"
        description="Configure nome, tipo e os módulos visíveis em cada organização e suborganização."
      />

      {admin.role === "master" ? (
        <section aria-label="Nova organização principal" className="space-y-3">
          <h2 className="section-title">Nova organização principal</h2>
          <div className="surface p-5">
            <OrganizationCreateForm />
          </div>
        </section>
      ) : null}

      <section aria-label="Configurações" className="space-y-3">
        {organizations.map((item) => (
          <article key={item.id} className="surface space-y-3 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="section-title">{item.name}</h2>
              <span className="chip">
                {item.parentId === null ? "Organização principal" : "Suborganização"}
              </span>
            </div>
            <OrganizationSettingsForm organization={item} />
          </article>
        ))}
      </section>
    </div>
  );
}

export const instant = false;

export default function AdminOrganizationsPage() {
  return (
    <AppShell>
      <Suspense fallback={<EventsPageSkeleton />}>
        <OrganizationsSettingsContent />
      </Suspense>
    </AppShell>
  );
}
