import { Suspense } from "react";
import { InvitePageSkeleton } from "@/components/ui/skeletons";
import { eq } from "drizzle-orm";
import { InviteAcceptForm } from "@/components/auth/invite-accept-form";
import { AuthShell } from "@/components/auth/auth-shell";
import { isInviteUsable } from "@/lib/auth/policy";
import { getDb } from "@/lib/db";
import { invitation } from "@/lib/db/schema";
import { Metadata } from "next";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata(
  "Aceitar convite",
  "Aceite o convite e crie a sua conta para aceder o ministério de louvor.",
);

async function InviteContent({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const [invite] = await getDb()
    .select({
      email: invitation.email,
      acceptedAt: invitation.acceptedAt,
      expiresAt: invitation.expiresAt,
    })
    .from(invitation)
    .where(eq(invitation.token, token))
    .limit(1);

  if (!invite || !isInviteUsable(invite)) {
    return (
      <div className="surface space-y-2 p-6">
        <h1 className="text-2xl font-semibold tracking-[-0.03em]">
          Convite inválido
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Este convite já foi utilizado ou expirou. Peça um novo convite ao
          administrador.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
          Aceitar convite
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Defina o seu nome e uma palavra-passe para começar a usar o Cântico.
        </p>
      </div>
      <div className="surface p-5 sm:p-6">
        <InviteAcceptForm token={token} email={invite.email} />
      </div>
    </div>
  );
}

export default function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <AuthShell>
      <Suspense fallback={<InvitePageSkeleton />}>
        <InviteContent params={params} />
      </Suspense>
    </AuthShell>
  );
}
