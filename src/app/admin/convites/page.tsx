import { Suspense } from "react";
import { AdminInvitesPageSkeleton } from "@/components/ui/skeletons";
import { desc } from "drizzle-orm";
import { AppShell } from "@/components/layout/app-shell";
import { InviteAdminForm } from "@/components/auth/invite-admin-form";
import { requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { invitation, user } from "@/lib/db/schema";
import { Metadata } from "next";

export const metadata: Metadata = { title: "Convites" };

async function AdminContent() {
  await requireAdmin();
  const db = getDb();
  const [users, invites] = await Promise.all([
    db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
      })
      .from(user)
      .orderBy(desc(user.createdAt)),
    db
      .select({
        id: invitation.id,
        email: invitation.email,
        role: invitation.role,
        expiresAt: invitation.expiresAt,
        acceptedAt: invitation.acceptedAt,
        createdAt: invitation.createdAt,
      })
      .from(invitation)
      .orderBy(desc(invitation.createdAt))
      .limit(50),
  ]);

  return (
    <div className="space-y-8">
      <div className="pb-4 border-b border-border space-y-1">
        <h1 className="text-2xl font-semibold tracking-[-0.03em]">
          Convites e membros
        </h1>
        <p className="text-sm text-muted-foreground">
          Envie convites por email e consulte os membros desta instalação.
        </p>
      </div>

      <section aria-label="Enviar convite" className="space-y-4">
        <h2 className="text-sm font-medium text-muted-foreground">
          Novo convite
        </h2>
        <InviteAdminForm />
      </section>

      <section aria-label="Convites recentes" className="space-y-2">
        <h2 className="text-sm font-medium text-muted-foreground">
          Convites recentes
        </h2>
        <div className="divide-y divide-border">
          {invites.length === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">
              Nenhum convite enviado ainda.
            </p>
          ) : (
            invites.map((invite) => (
              <div
                key={invite.id}
                className="flex items-center justify-between gap-3 py-3.5 min-h-12"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{invite.email}</p>
                  <p className="text-xs text-muted-foreground font-mono tabular-nums mt-0.5">
                    {invite.role === "admin" ? "Administrador" : "Membro"} ·{" "}
                    {invite.acceptedAt ? "Aceito" : "Pendente"}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <section aria-label="Membros" className="space-y-2">
        <h2 className="text-sm font-medium text-muted-foreground">Membros</h2>
        <div className="divide-y divide-border">
          {users.map((member) => (
            <div
              key={member.id}
              className="flex items-center justify-between gap-3 py-3.5 min-h-12"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">{member.name}</p>
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  {member.email}
                </p>
              </div>
              <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium shrink-0">
                {member.role === "admin" ? "Administrador" : "Membro"}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default function AdminInvitesPage() {
  return (
    <AppShell>
      <Suspense
        fallback={<AdminInvitesPageSkeleton />}
      >
        <AdminContent />
      </Suspense>
    </AppShell>
  );
}
