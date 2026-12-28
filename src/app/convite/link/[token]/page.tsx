import { Suspense } from "react";
import type { Metadata } from "next";
import { eq, and, isNull, gt } from "drizzle-orm";
import { AuthShell } from "@/components/auth/auth-shell";
import { InviteLinkRegisterForm } from "@/components/auth/invite-link-register-form";
import { InvitePageSkeleton } from "@/components/ui/skeletons";
import {
  hashInviteLinkToken,
  isInviteLinkUsable,
} from "@/lib/auth/invite-links";
import { getDb } from "@/lib/db";
import { inviteLink, organization } from "@/lib/db/schema";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata(
  "Pedir acesso",
  "Registe-se através de um link de convite da organização.",
);

async function InviteLinkContent({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const [link] = await getDb()
    .select({
      id: inviteLink.id,
      revokedAt: inviteLink.revokedAt,
      expiresAt: inviteLink.expiresAt,
      organizationName: organization.name,
    })
    .from(inviteLink)
    .innerJoin(organization, eq(organization.id, inviteLink.organizationId))
    .where(
      and(
        eq(inviteLink.tokenHash, hashInviteLinkToken(token)),
        isNull(inviteLink.revokedAt),
        gt(inviteLink.expiresAt, new Date()),
      ),
    )
    .limit(1);

  if (!link || !isInviteLinkUsable(link)) {
    return (
      <div className="surface space-y-2 p-6">
        <h1 className="text-2xl font-semibold tracking-[-0.03em]">
          Link inválido ou expirado
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Este link de convite expirou ou foi revogado. Peça um novo link ao
          administrador da organização.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
          Pedir acesso
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Registe-se para entrar em{" "}
          <span className="font-medium text-foreground">
            {link.organizationName}
          </span>
          . O pedido fica pendente até aprovação de um líder ou administrador.
        </p>
      </div>
      <div className="surface p-5 sm:p-6">
        <InviteLinkRegisterForm token={token} />
      </div>
    </div>
  );
}

export default function InviteLinkPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <AuthShell>
      <Suspense fallback={<InvitePageSkeleton />}>
        <InviteLinkContent params={params} />
      </Suspense>
    </AuthShell>
  );
}
