import { Suspense } from "react";
import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import { buildOrganizationPageMetadata } from "@/lib/organization-metadata";
import { AppShell } from "@/components/layout/app-shell";
import { AvatarEditor } from "@/components/avatar/avatar-editor";
import { ProfilePageSkeleton } from "@/components/ui/skeletons";
import { requireUser } from "@/lib/auth/session";
import { getUserAvatar } from "@/lib/avatar/queries";

export async function generateMetadata(): Promise<Metadata> {
  return buildOrganizationPageMetadata(
    "Editar avatar",
    "Personalize o seu músico com cabelo, roupa, acessórios e instrumento.",
  );
}

async function AvatarContent() {
  "use cache: private";
  cacheLife("minutes");

  const user = await requireUser();
  const avatarConfig = await getUserAvatar(user.id);
  return (
    <AvatarEditor
      initialConfig={avatarConfig}
      name={user.name}
      userId={user.id}
    />
  );
}

export const instant = false;

export default function AvatarPage() {
  return (
    <AppShell>
      <Suspense fallback={<ProfilePageSkeleton />}>
        <AvatarContent />
      </Suspense>
    </AppShell>
  );
}
