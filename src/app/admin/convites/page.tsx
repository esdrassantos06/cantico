import { Suspense } from "react";
import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import { Mail, Users } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { InviteAdminForm } from "@/components/auth/invite-admin-form";
import { PageHeader } from "@/components/ui/page-header";
import { AdminInvitesPageSkeleton } from "@/components/ui/skeletons";
import { requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { invitation, user } from "@/lib/db/schema";
import { desc } from "drizzle-orm";

export const metadata: Metadata = { title: "Convites" };

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return `${first}${last}`.toUpperCase();
}

async function AdminContent() {
  "use cache: private";
  cacheLife("minutes");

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
      <PageHeader
        title="Convites e membros"
        description="Envie convites por email e consulte os membros desta instalação."
      />

      <section aria-label="Enviar convite" className="space-y-3">
        <h2 className="section-title flex items-center gap-2">
          <Mail className="size-4 text-primary" aria-hidden="true" />
          Novo convite
        </h2>
        <div className="surface p-5 sm:p-6">
          <InviteAdminForm />
        </div>
      </section>

      <section aria-label="Convites recentes" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="section-title">Convites recentes</h2>
          <span className="chip font-mono tabular-nums">{invites.length}</span>
        </div>
        {invites.length === 0 ? (
          <div className="surface px-4 py-6 text-center">
            <p className="text-sm text-muted-foreground">
              Nenhum convite enviado ainda.
            </p>
          </div>
        ) : (
          <div className="surface divide-y divide-border overflow-hidden">
            {invites.map((invite) => (
              <div
                key={invite.id}
                className="flex min-h-16 items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
              >
                <div className="min-w-0 space-y-1">
                  <p className="truncate text-sm font-medium">{invite.email}</p>
                  <p className="truncate font-mono text-xs text-muted-foreground">
                    {invite.role === "admin" ? "Administrador" : "Membro"}
                  </p>
                </div>
                <span
                  className={
                    invite.acceptedAt
                      ? "chip shrink-0 bg-accent text-accent-foreground"
                      : "chip shrink-0"
                  }
                >
                  {invite.acceptedAt ? "Aceito" : "Pendente"}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section aria-label="Membros" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="section-title flex items-center gap-2">
            <Users className="size-4 text-primary" aria-hidden="true" />
            Membros
          </h2>
          <span className="chip font-mono tabular-nums">{users.length}</span>
        </div>
        <div className="surface divide-y divide-border overflow-hidden">
          {users.map((member) => (
            <div
              key={member.id}
              className="flex min-h-16 items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-[11px] font-semibold text-muted-foreground"
                  aria-hidden="true"
                >
                  {getInitials(member.name)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{member.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {member.email}
                  </p>
                </div>
              </div>
              <span
                className={
                  member.role === "admin"
                    ? "chip shrink-0 bg-accent text-accent-foreground"
                    : "chip shrink-0"
                }
              >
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
      <Suspense fallback={<AdminInvitesPageSkeleton />}>
        <AdminContent />
      </Suspense>
    </AppShell>
  );
}
