import { Suspense } from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { ProfileClient } from "@/components/profile/profile-client";
import { ProfilePageSkeleton } from "@/components/ui/skeletons";
import { requireUser } from "@/lib/auth/session";
import {
  getUserInstrumentTags,
  getUserPreferredSongs,
} from "@/lib/events/queries";

export const metadata: Metadata = { title: "Perfil" };

async function ProfileContent() {
  const user = await requireUser();
  const [tags, preferredSongs] = await Promise.all([
    getUserInstrumentTags(user.id),
    getUserPreferredSongs(user.id),
  ]);

  return (
    <ProfileClient
      user={{ name: user.name, email: user.email, role: user.role }}
      initialTags={tags}
      preferredSongs={preferredSongs}
    />
  );
}

export default function ProfilePage() {
  return (
    <AppShell>
      <Suspense fallback={<ProfilePageSkeleton />}>
        <ProfileContent />
      </Suspense>
    </AppShell>
  );
}
