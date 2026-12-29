import { PublicShell } from "@/components/sharing/public-shell";
import { PrivacyPageSkeleton } from "@/components/ui/skeletons";

export default function PrivacyLoading() {
  return (
    <PublicShell>
      <PrivacyPageSkeleton />
    </PublicShell>
  );
}
