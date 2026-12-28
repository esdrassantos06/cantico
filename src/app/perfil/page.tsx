import { Suspense } from "react";
import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/metadata";
import { AppShell } from "@/components/layout/app-shell";
import { ProfileClient } from "@/components/profile/profile-client";
import { ProfilePageSkeleton } from "@/components/ui/skeletons";
import { requireUser } from "@/lib/auth/session";
import {
  getUserInstrumentTags,
  getUserPreferredSongs,
} from "@/lib/events/queries";
import { getUserMinistries } from "@/lib/admin/members";

export const metadata: Metadata = buildPageMetadata(
  "Perfil",
  "Configure seus instrumentos, ministérios e tons preferidos.",
);

async function ProfileContent() {
  "use cache: private";
  cacheLife("minutes");

  const user = await requireUser();
  const [tags, preferredSongs, ministries] = await Promise.all([
    getUserInstrumentTags(user.id),
    getUserPreferredSongs(user.id, user.organizationId),
    getUserMinistries(user.id, user.organizationId),
  ]);

  return (
    <ProfileClient
      user={{ name: user.name, email: user.email, role: user.role }}
      initialTags={tags}
      preferredSongs={preferredSongs}
      ministries={ministries.map((item) => item.name)}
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
