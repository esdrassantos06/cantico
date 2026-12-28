import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { ResetPasswordPageSkeleton } from "@/components/ui/skeletons";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata(
  "Redefinir palavra-passe",
  "Defina uma nova palavra-passe para a sua conta do Cântico.",
);

async function ResetPasswordContent({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; error?: string }>;
}) {
  const { token, error } = await searchParams;
  const invalid = Boolean(error) || !token;

  return (
    <>
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
          Redefinir palavra-passe
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {invalid
            ? "O link de recuperação expirou ou já foi utilizado."
            : "Escolha uma nova palavra-passe para a sua conta."}
        </p>
      </div>
      <div className="surface p-5 sm:p-6">
        {invalid || !token ? (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-muted-foreground">
              Peça a um administrador que envie um novo email de recuperação de
              palavra-passe.
            </p>
            <Link href="/login" prefetch className="btn btn-outline w-full">
              Voltar para o login
            </Link>
          </div>
        ) : (
          <ResetPasswordForm token={token} />
        )}
      </div>
    </>
  );
}

export default function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; error?: string }>;
}) {
  return (
    <AuthShell>
      <Suspense fallback={<ResetPasswordPageSkeleton />}>
        <ResetPasswordContent searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}
