import { Suspense } from "react";
import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import { AdminHelpGuide } from "@/components/admin/admin-help-guide";
import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/ui/page-header";
import { EventsPageSkeleton } from "@/components/ui/skeletons";
import { requireLeader } from "@/lib/auth/session";
import { buildOrganizationPageMetadata } from "@/lib/organization-metadata";

export async function generateMetadata(): Promise<Metadata> {
  return buildOrganizationPageMetadata(
    "Guia de administração",
    "Explicação de cada área que administradores, líderes e admin masters podem gerir no Cântico.",
  );
}

async function HelpView() {
  "use cache: private";
  cacheLife("minutes");

  const user = await requireLeader();
  return (
    <div className="space-y-6">
      <PageHeader
        title="Guia de administração"
        description="Tudo o que administradores, líderes e admin masters podem gerir no Cântico, explicado por área."
        badge={
          <span className="chip bg-accent text-accent-foreground">Ajuda</span>
        }
      />
      <AdminHelpGuide role={user.role} />
    </div>
  );
}

export const instant = false;

export default function AdminHelpPage() {
  return (
    <AppShell>
      <Suspense fallback={<EventsPageSkeleton />}>
        <HelpView />
      </Suspense>
    </AppShell>
  );
}
