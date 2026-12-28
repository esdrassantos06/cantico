import { Suspense } from "react";
import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/metadata";
import { Users } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { OrganizationCreateForm } from "@/components/admin/organization-create-form";
import { MemberAnonymizeForm } from "@/components/admin/member-anonymize-form";
import { MemberDeleteForm } from "@/components/admin/member-delete-form";
import { MemberResetPasswordForm } from "@/components/admin/member-reset-password-form";
import { MemberRoleForm } from "@/components/admin/member-role-form";
import {
  MinistryAssignForm,
  MinistryCreateForm,
  MinistryDeleteForm,
  MinistryUnassignForm,
} from "@/components/admin/ministry-forms";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { EventsPageSkeleton } from "@/components/ui/skeletons";
import { requireAdmin } from "@/lib/auth/session";
import { getAdminMembersData } from "@/lib/admin/members";
import { buildPaginationHref, paginate, parsePageParam } from "@/lib/pagination";

export const metadata: Metadata = buildPageMetadata(
  "Membros",
  "Gerencie papéis, membros e ministérios da igreja.",
);

const PAGE_SIZE = 10;

async function MembersContent({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { page } = await searchParams;
  return <MembersView page={parsePageParam(page)} />;
}

async function MembersView({ page }: { page: number }) {
  "use cache: private";
  cacheLife("minutes");

  const admin = await requireAdmin();
  const { members, allMinistries } = await getAdminMembersData(
    admin.organizationId,
  );
  const result = paginate(members, page, PAGE_SIZE);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Membros e suborganizações"
        description="Gerir papéis, suborganizações e consultar instrumentos dos membros."
      />

      {admin.role === "master" ? (
        <section aria-label="Organizações" className="space-y-3">
          <h2 className="section-title">Nova organização principal</h2>
          <div className="surface p-5">
            <OrganizationCreateForm />
          </div>
        </section>
      ) : null}

      <section aria-label="Suborganizações" className="space-y-3">
        <h2 className="section-title">Suborganizações</h2>
        <div className="surface space-y-4 p-5">
          <MinistryCreateForm />
          {allMinistries.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhuma suborganização criada ainda.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {allMinistries.map((item) => (
                <MinistryDeleteForm
                  key={item.id}
                  ministryId={item.id}
                  name={item.name}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <section aria-label="Membros" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="section-title flex items-center gap-2">
            <Users className="size-4 text-primary" aria-hidden="true" />
            Membros
          </h2>
          <span className="chip font-mono">
            <AnimatedNumber value={members.length} />
          </span>
        </div>
        <div className="space-y-3">
          {result.items.map((member) => {
            const availableMinistries = allMinistries.filter(
              (item) =>
                !member.ministries.some((assigned) => assigned.id === item.id),
            );
            return (
              <article
                key={member.id}
                className="surface space-y-4 p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <h3 className="truncate text-[15px] font-semibold tracking-[-0.01em]">
                      {member.name}
                    </h3>
                    <p className="truncate text-xs text-muted-foreground">
                      {member.email}
                    </p>
                    {member.tags.length > 0 ? (
                      <p className="pt-0.5 text-xs text-muted-foreground">
                        {member.tags.join(" · ")}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-start gap-2 sm:flex-col sm:items-end">
                    <MemberRoleForm
                      userId={member.id}
                      memberName={member.name}
                      role={member.role}
                      canAssignMaster={admin.role === "master"}
                    />
                    <MemberResetPasswordForm
                      userId={member.id}
                      memberName={member.name}
                    />
                    {member.id !== admin.id ? (
                      <>
                        <MemberAnonymizeForm
                          userId={member.id}
                          memberName={member.name}
                        />
                        <MemberDeleteForm
                          userId={member.id}
                          memberName={member.name}
                        />
                      </>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
                  {member.ministries.map((item) => (
                    <MinistryUnassignForm
                      key={item.id}
                      userId={member.id}
                      memberName={member.name}
                      ministryId={item.id}
                      ministryName={item.name}
                    />
                  ))}
                  {availableMinistries.length > 0 ? (
                    <MinistryAssignForm
                      userId={member.id}
                      memberName={member.name}
                      availableMinistries={availableMinistries}
                    />
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
        <Pagination
          page={result.page}
          totalPages={result.totalPages}
          totalItems={result.totalItems}
          itemLabel="membros"
          previousHref={buildPaginationHref("/admin/membros", result.page - 1)}
          nextHref={buildPaginationHref("/admin/membros", result.page + 1)}
        />
      </section>
    </div>
  );
}

export const instant = false;

export default function AdminMembersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  return (
    <AppShell>
      <Suspense fallback={<EventsPageSkeleton />}>
        <MembersContent searchParams={searchParams} />
      </Suspense>
    </AppShell>
  );
}
