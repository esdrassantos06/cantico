import { Suspense } from "react";
import { SongFormPageSkeleton } from "@/components/ui/skeletons";
import { AppShell } from "@/components/layout/app-shell";
import { SongCreateForm } from "@/components/repertoire/song-create-form";
import { requireAdmin } from "@/lib/auth/session";
import { Metadata } from "next";

export const metadata: Metadata = { title: "Nova música" };

async function NewSongContent() {
  await requireAdmin();

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-border space-y-1">
        <h1 className="text-2xl font-semibold tracking-[-0.03em]">
          Nova música
        </h1>
        <p className="text-sm text-muted-foreground">
          Cadastre a música e a primeira versão com link.
        </p>
      </div>
      <SongCreateForm />
    </div>
  );
}

export default function NewSongPage() {
  return (
    <AppShell>
      <Suspense
        fallback={<SongFormPageSkeleton />}
      >
        <NewSongContent />
      </Suspense>
    </AppShell>
  );
}
