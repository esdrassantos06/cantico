import { Suspense } from "react";
import { cacheLife } from "next/cache";
import { RepertoirePageSkeleton } from "@/components/ui/skeletons";
import { AppShell } from "@/components/layout/app-shell";
import { RepertoireClient } from "@/components/repertoire/repertoire-client";
import { requireModule } from "@/lib/auth/session";
import {
  getSongsByBank,
  getSongTags,
  getUserPreferredKeys,
} from "@/lib/repertoire/queries";
import { Metadata } from "next";
import { buildOrganizationPageMetadata } from "@/lib/organization-metadata";

export async function generateMetadata(): Promise<Metadata> {
  return buildOrganizationPageMetadata(
    "Repertório",
    "Consulte o Repertório Oficial e as Músicas Externas com versões, tons e cifras.",
  );
}

async function RepertoireContent() {
  "use cache: private";
  cacheLife("minutes");

  const user = await requireModule("repertoire");
  const [officialSongs, externalSongs, preferredKeys, allTags] =
    await Promise.all([
      getSongsByBank("official", user.organizationId),
      getSongsByBank("external", user.organizationId),
      getUserPreferredKeys(user.id),
      getSongTags(user.organizationId),
    ]);

  return (
    <RepertoireClient
      officialSongs={officialSongs}
      externalSongs={externalSongs}
      preferredKeys={preferredKeys}
      allTags={allTags}
      isAdmin={
        user.role === "master" ||
        user.role === "admin" ||
        user.role === "leader"
      }
    />
  );
}

export const instant = false;

export default function RepertoirePage() {
  return (
    <AppShell>
      <Suspense fallback={<RepertoirePageSkeleton />}>
        <RepertoireContent />
      </Suspense>
    </AppShell>
  );
}
