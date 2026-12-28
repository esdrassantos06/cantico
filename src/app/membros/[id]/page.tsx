import { Suspense } from "react";
import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { buildOrganizationPageMetadata } from "@/lib/organization-metadata";
import { AppShell } from "@/components/layout/app-shell";
import { MemberProfileView } from "@/components/members/member-directory";
import { ProfilePageSkeleton } from "@/components/ui/skeletons";
import { requireUser } from "@/lib/auth/session";
import { getMinistryMemberProfile } from "@/lib/members/queries";

export async function generateMetadata(): Promise<Metadata> {
  return buildOrganizationPageMetadata(
    "Perfil de membro",
    "Perfil, avatar e instrumentos de um membro do ministério.",
  );
}

async function MemberProfileContent({ memberId }: { memberId: string }) {
  "use cache: private";
  cacheLife("minutes");

  const user = await requireUser();
  const parsed = z.uuid().safeParse(memberId);
  if (!parsed.success) notFound();
  const member = await getMinistryMemberProfile(
    user.activeOrganizationId,
    parsed.data,
    user.organizationName,
  );
  if (!member) notFound();
  return <MemberProfileView member={member} isSelf={member.id === user.id} />;
}

export const instant = false;

export default async function MemberProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <AppShell>
      <Suspense fallback={<ProfilePageSkeleton />}>
        <MemberProfileContent memberId={id} />
      </Suspense>
    </AppShell>
  );
}
