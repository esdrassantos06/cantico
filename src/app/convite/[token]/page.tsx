import { Suspense } from "react";
import { InvitePageSkeleton } from "@/components/ui/skeletons";
import { eq } from "drizzle-orm";
import { InviteAcceptForm } from "@/components/auth/invite-accept-form";
import { isInviteUsable } from "@/lib/auth/policy";
import { getDb } from "@/lib/db";
import { invitation } from "@/lib/db/schema";
import { Metadata } from "next";

export const metadata: Metadata = { title: "Aceitar convite" };

async function InviteContent({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const [invite] = await getDb()
    .select({ email: invitation.email, acceptedAt: invitation.acceptedAt, expiresAt: invitation.expiresAt })
    .from(invitation)
    .where(eq(invitation.token, token))
    .limit(1);

  if (!invite || !isInviteUsable(invite)) {
    return (
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-[-0.03em]">
          Convite inválido
        </h1>
        <p className="text-sm text-muted-foreground">
          Este convite expirou ou já foi utilizado. Peça um novo convite ao
          administrador.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-[-0.03em]">
          Aceitar convite
        </h1>
        <p className="text-sm text-muted-foreground">
          Defina seu nome e uma senha para acessar o Cântico.
        </p>
      </div>
      <InviteAcceptForm token={token} email={invite.email} />
    </div>
  );
}

export default function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <main className="min-h-dvh bg-background text-foreground flex flex-col">
      <div className="flex-1 flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-sm">
          <Suspense
            fallback={<InvitePageSkeleton />}
          >
            <InviteContent params={params} />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
