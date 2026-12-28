import { Suspense } from "react";
import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import { buildOrganizationPageMetadata } from "@/lib/organization-metadata";
import { AppShell } from "@/components/layout/app-shell";
import { MembersDirectory } from "@/components/members/member-directory";
import { EventsPageSkeleton } from "@/components/ui/skeletons";
import { requireUser } from "@/lib/auth/session";
import { getMinistryMembers } from "@/lib/members/queries";

export async function generateMetadata(): Promise<Metadata> {
  return buildOrganizationPageMetadata(
    "Membros",
    "Conheça os membros do seu ministério, os respetivos avatares e instrumentos.",
  );
}

async function MembersContent() {
  "use cache: private";
  cacheLife("minutes");

  const user = await requireUser();
  const members = await getMinistryMembers(user.activeOrganizationId);
  return (
    <MembersDirectory
      members={members}
      currentUserId={user.id}
      ministryName={user.organizationName}
    />
  );
}

export const instant = false;

export default function MembersPage() {
  return (
    <AppShell>
      <Suspense fallback={<EventsPageSkeleton />}>
        <MembersContent />
      </Suspense>
    </AppShell>
  );
}
