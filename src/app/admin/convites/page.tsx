import { Suspense } from "react";
import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import { buildOrganizationPageMetadata } from "@/lib/organization-metadata";
import { Mail, Users } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { AvatarMotion } from "@/components/avatar/avatar-motion";
import { InviteAdminForm } from "@/components/auth/invite-admin-form";
import { InviteRevokeForm } from "@/components/auth/invite-revoke-form";
import { ClearInvitationsButton } from "@/components/auth/clear-invitations-button";
import { InviteLinkManager } from "@/components/auth/invite-link-manager";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { AdminInvitesPageSkeleton } from "@/components/ui/skeletons";
import { requireLeader } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import {
  invitation,
  inviteLink,
  organizationMember,
  pendingMember,
  user,
  userAvatar,
} from "@/lib/db/schema";
import { parseAvatarConfig } from "@/lib/avatar/config";
import {
  buildPaginationHref,
  paginate,
  parsePageParam,
} from "@/lib/pagination";
import { and, desc, eq, gt, isNull } from "drizzle-orm";

export async function generateMetadata(): Promise<Metadata> {
  return buildOrganizationPageMetadata(
    "Convites",
    "Gere, acompanhe e revogue convites de acesso ao Cântico.",
  );
}

const ROLE_LABELS: Record<string, string> = {
  master: "Admin master",
  admin: "Administrador",
  leader: "Líder",
  minister: "Ministro",
  member: "Membro",
  user: "Membro",
};

async function AdminContent({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; invitesPage?: string }>;
}) {
  const { page, invitesPage } = await searchParams;
  return (
    <AdminView
      page={parsePageParam(page)}
      invitesPage={parsePageParam(invitesPage)}
    />
  );
}

async function AdminView({
  page,
  invitesPage,
}: {
  page: number;
  invitesPage: number;
}) {
  "use cache: private";
  cacheLife("minutes");

  const admin = await requireLeader();
  const db = getDb();
  const [users, invites, activeLinks, pendingRequests] = await Promise.all([
    db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        role: organizationMember.role,
        isMasterAdmin: user.isMasterAdmin,
        createdAt: organizationMember.createdAt,
        avatarConfig: userAvatar.config,
      })
      .from(organizationMember)
      .innerJoin(user, eq(user.id, organizationMember.userId))
      .leftJoin(userAvatar, eq(userAvatar.userId, user.id))
      .where(eq(organizationMember.organizationId, admin.organizationId))
      .orderBy(desc(organizationMember.createdAt)),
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
      .where(eq(invitation.organizationId, admin.organizationId))
      .orderBy(desc(invitation.createdAt)),
    db
      .select({
        id: inviteLink.id,
        expiresAt: inviteLink.expiresAt,
        createdAt: inviteLink.createdAt,
        createdByName: user.name,
      })
      .from(inviteLink)
      .leftJoin(user, eq(user.id, inviteLink.createdBy))
      .where(
        and(
          eq(inviteLink.organizationId, admin.organizationId),
          isNull(inviteLink.revokedAt),
          gt(inviteLink.expiresAt, new Date()),
        ),
      )
      .orderBy(desc(inviteLink.createdAt)),
    db
      .select({
        id: pendingMember.id,
        name: pendingMember.name,
        email: pendingMember.email,
        createdAt: pendingMember.createdAt,
      })
      .from(pendingMember)
      .where(eq(pendingMember.organizationId, admin.organizationId))
      .orderBy(desc(pendingMember.createdAt)),
  ]);
  const dateFormatter = new Intl.DateTimeFormat("pt-PT", {
    timeZone: process.env.APP_TIMEZONE?.trim() || "Europe/Lisbon",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  const formatDateTime = (value: Date) => dateFormatter.format(value);
  const links = activeLinks.map((link) => ({
    id: link.id,
    expiresAt: formatDateTime(link.expiresAt),
    createdAt: formatDateTime(link.createdAt),
    createdByName: link.createdByName,
  }));
  const pending = pendingRequests.map((request) => ({
    id: request.id,
    name: request.name,
    email: request.email,
    createdAt: formatDateTime(request.createdAt),
  }));
  const invitesResult = paginate(invites, invitesPage, 10);
  const usersWithAvatars = users.map((member) => ({
    ...member,
    avatar: parseAvatarConfig(member.avatarConfig),
  }));
  const usersResult = paginate(usersWithAvatars, page, 20);
  const membersParam =
    usersResult.page > 1 ? String(usersResult.page) : undefined;
  const invitesParam =
    invitesResult.page > 1 ? String(invitesResult.page) : undefined;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Convites e adesões"
        description="Convide membros por email ou link, aprove pedidos pendentes e consulte quem já pertence à organização."
      />

      <section aria-label="Enviar convite" className="space-y-3">
        <h2 className="section-title flex items-center gap-2">
          <Mail className="size-4 text-primary" aria-hidden="true" />
          Novo convite
        </h2>
        <div className="surface p-5 sm:p-6">
          <InviteAdminForm
            canInviteAdmins={admin.role === "admin" || admin.role === "master"}
          />
        </div>
      </section>

      <section aria-label="Convidar por link" className="space-y-3">
        <h2 className="section-title flex items-center gap-2">
          <Users className="size-4 text-primary" aria-hidden="true" />
          Convidar por link
        </h2>
        <InviteLinkManager links={links} pending={pending} />
      </section>

      <section aria-label="Convites recentes" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="section-title">Convites recentes</h2>
            <span className="chip font-mono tabular-nums">
              {invites.length}
            </span>
          </div>
          {invites.length > 0 ? <ClearInvitationsButton /> : null}
        </div>
        {invites.length === 0 ? (
          <div className="surface px-4 py-6 text-center">
            <p className="text-sm text-muted-foreground">
              Nenhum convite enviado ainda.
            </p>
          </div>
        ) : (
          <>
            <div className="surface divide-y divide-border overflow-hidden">
              {invitesResult.items.map((invite) => (
                <div
                  key={invite.id}
                  className="flex min-h-16 items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="truncate text-sm font-medium">
                      {invite.email}
                    </p>
                    <p className="truncate font-mono text-xs text-muted-foreground">
                      {ROLE_LABELS[invite.role] ?? invite.role}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={
                        invite.acceptedAt
                          ? "chip shrink-0 bg-accent text-accent-foreground"
                          : "chip shrink-0"
                      }
                    >
                      {invite.acceptedAt ? "Aceito" : "Pendente"}
                    </span>
                    {!invite.acceptedAt ? (
                      <InviteRevokeForm
                        invitationId={invite.id}
                        email={invite.email}
                      />
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
            <Pagination
              page={invitesResult.page}
              totalPages={invitesResult.totalPages}
              totalItems={invitesResult.totalItems}
              itemLabel="convites"
              previousHref={buildPaginationHref(
                "/admin/convites",
                invitesResult.page - 1,
                { param: "invitesPage", params: { page: membersParam } },
              )}
              nextHref={buildPaginationHref(
                "/admin/convites",
                invitesResult.page + 1,
                { param: "invitesPage", params: { page: membersParam } },
              )}
            />
          </>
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
          {usersResult.items.map((member) => (
            <div
              key={member.id}
              className="flex min-h-16 items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className="inline-flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full ring-1 ring-border"
                  aria-hidden="true"
                >
                  <AvatarMotion
                    config={member.avatar}
                    name={member.name}
                    size={40}
                    decorative
                    className="h-auto w-10 shrink-0"
                  />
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
                  member.isMasterAdmin || member.role === "admin"
                    ? "chip shrink-0 bg-accent text-accent-foreground"
                    : "chip shrink-0"
                }
              >
                {ROLE_LABELS[member.isMasterAdmin ? "master" : member.role] ??
                  member.role}
              </span>
            </div>
          ))}
        </div>
        <Pagination
          page={usersResult.page}
          totalPages={usersResult.totalPages}
          totalItems={usersResult.totalItems}
          itemLabel="membros"
          previousHref={buildPaginationHref(
            "/admin/convites",
            usersResult.page - 1,
            { params: { invitesPage: invitesParam } },
          )}
          nextHref={buildPaginationHref(
            "/admin/convites",
            usersResult.page + 1,
            { params: { invitesPage: invitesParam } },
          )}
        />
      </section>
    </div>
  );
}

export const instant = false;

export default function AdminInvitesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; invitesPage?: string }>;
}) {
  return (
    <AppShell>
      <Suspense fallback={<AdminInvitesPageSkeleton />}>
        <AdminContent searchParams={searchParams} />
      </Suspense>
    </AppShell>
  );
}
