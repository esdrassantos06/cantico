import { Suspense } from "react";
import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import { buildOrganizationPageMetadata } from "@/lib/organization-metadata";
import { AppShell } from "@/components/layout/app-shell";
import { ProfileClient } from "@/components/profile/profile-client";
import { ProfilePageSkeleton } from "@/components/ui/skeletons";
import { requireUser } from "@/lib/auth/session";
import {
  getUserInstrumentTags,
  getUserPreferredSongs,
} from "@/lib/events/queries";
import { getUserMinistries } from "@/lib/admin/members";
import { getUserAvatar } from "@/lib/avatar/queries";
import { getUserBio } from "@/lib/profile/queries";

export async function generateMetadata(): Promise<Metadata> {
  return buildOrganizationPageMetadata(
    "Perfil",
    "Configure seus instrumentos, ministérios e tons preferidos.",
  );
}

async function ProfileContent() {
  "use cache: private";
  cacheLife("minutes");

  const user = await requireUser();
  const [tags, preferredSongs, ministries, avatarConfig, bio] =
    await Promise.all([
      getUserInstrumentTags(user.id),
      getUserPreferredSongs(user.id, user.organizationId),
      getUserMinistries(user.id, user.organizationId),
      getUserAvatar(user.id),
      getUserBio(user.id),
    ]);

  return (
    <ProfileClient
      user={{ name: user.name, email: user.email, role: user.role }}
      initialBio={bio}
      initialTags={tags}
      preferredSongs={preferredSongs}
      ministries={ministries.map((item) => item.name)}
      avatarConfig={avatarConfig}
    />
  );
}

export const instant = false;

export default function ProfilePage() {
  return (
    <AppShell>
      <Suspense fallback={<ProfilePageSkeleton />}>
        <ProfileContent />
      </Suspense>
    </AppShell>
  );
}
