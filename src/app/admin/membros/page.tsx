import { Suspense } from "react";
import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import { buildOrganizationPageMetadata } from "@/lib/organization-metadata";
import { AppShell } from "@/components/layout/app-shell";
import { MembersAdminClient } from "@/components/admin/members-admin-client";
import { OrganizationCreateDialog } from "@/components/admin/organization-create-dialog";
import { OrganizationContextBanner } from "@/components/admin/organization-context-banner";
import { PageHeader } from "@/components/ui/page-header";
import { EventsPageSkeleton } from "@/components/ui/skeletons";
import { requireAdmin } from "@/lib/auth/session";
import { getAdminMembersData } from "@/lib/admin/members";

export async function generateMetadata(): Promise<Metadata> {
  return buildOrganizationPageMetadata(
    "Membros",
    "Gerencie papéis, membros e suborganizações da igreja.",
  );
}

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
        description="Veja os membros do contexto ativo, o papel de cada um e as suborganizações a que pertencem. Mude de organização no menu para gerir outro contexto."
      />

      <OrganizationContextBanner
        organizationName={organizationName}
        contextName={admin.organizationName}
        isSuborganization={admin.isSuborganization}
        showSwitch
      />

      {admin.role === "master" ? (
        <section
          aria-label="Nova organização principal"
          className="surface flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5"
        >
          <div className="min-w-0">
            <h2 className="section-title">Nova organização principal</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Cria uma igreja, banda ou projeto independente.
            </p>
          </div>
          <OrganizationCreateDialog />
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
