import { Suspense } from "react";
import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/metadata";
import { AppShell } from "@/components/layout/app-shell";
import { MembersAdminClient } from "@/components/admin/members-admin-client";
import { OrganizationCreateForm } from "@/components/admin/organization-create-form";
import { OrganizationContextBanner } from "@/components/admin/organization-context-banner";
import { PageHeader } from "@/components/ui/page-header";
import { EventsPageSkeleton } from "@/components/ui/skeletons";
import { requireAdmin } from "@/lib/auth/session";
import { getAdminMembersData } from "@/lib/admin/members";

export const metadata: Metadata = buildPageMetadata(
  "Membros",
  "Gerencie papéis, membros e suborganizações da igreja.",
);

async function MembersContent() {
  return <MembersView />;
}

async function MembersView() {
  "use cache: private";
  cacheLife("minutes");

  const admin = await requireAdmin();
  const { members, allMinistries } = await getAdminMembersData(
    admin.organizationId,
  );
  const organizationName =
    admin.organizations.find((item) => item.id === admin.organizationId)
      ?.name ?? admin.organizationName;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Membros e suborganizações"
        description="Escolha uma organização no menu para ver membros, papéis e suborganizações. Cada membro mostra as suborganizações a que pertence."
      />

      <OrganizationContextBanner
        organizationName={organizationName}
        contextName={admin.organizationName}
        isSuborganization={admin.isSuborganization}
      />

      {admin.role === "master" ? (
        <section aria-label="Organizações" className="space-y-3">
          <h2 className="section-title">Nova organização principal</h2>
          <div className="surface p-5">
            <OrganizationCreateForm />
          </div>
        </section>
      ) : null}

      <MembersAdminClient
        adminId={admin.id}
        adminRole={admin.role}
        organizationName={organizationName}
        members={members}
        suborganizations={allMinistries}
      />
    </div>
  );
}

export const instant = false;

export default function AdminMembersPage() {
  return (
    <AppShell>
      <Suspense fallback={<EventsPageSkeleton />}>
        <MembersContent />
      </Suspense>
    </AppShell>
  );
}
