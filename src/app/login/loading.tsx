import { AuthShell } from "@/components/auth/auth-shell";
import { LoginPageSkeleton } from "@/components/ui/skeletons";

export default function LoginLoading() {
  return (
    <AuthShell>
      <LoginPageSkeleton />
    </AuthShell>
  );
}
