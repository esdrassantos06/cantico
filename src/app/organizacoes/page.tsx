import { Suspense } from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { OrganizationList } from "@/components/organizations/organization-list";
import { EventsPageSkeleton } from "@/components/ui/skeletons";
import { requireUser } from "@/lib/auth/session";
import { buildOrganizationPageMetadata } from "@/lib/organization-metadata";

export async function generateMetadata(): Promise<Metadata> {
  return buildOrganizationPageMetadata(
    "Organizações",
    "Escolha a organização que quer consultar ou gerir.",
  );
}

async function OrganizationsContent() {
  const user = await requireUser();
  return (
    <OrganizationList
      organizations={user.organizations}
      activeOrganizationId={user.organizationId}
      role={user.role}
    />
  );
}

export const instant = false;

export default function OrganizationsPage() {
  return (
    <AppShell>
      <Suspense fallback={<EventsPageSkeleton />}>
        <OrganizationsContent />
      </Suspense>
    </AppShell>
  );
}
