import { Suspense } from "react";
import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/metadata";
import { Plus, Trash2, Users } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { MemberDeleteForm } from "@/components/admin/member-delete-form";
import { MemberResetPasswordForm } from "@/components/admin/member-reset-password-form";
import { MemberRoleForm } from "@/components/admin/member-role-form";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { fieldClassName } from "@/components/ui/form-field";
import { EventsPageSkeleton } from "@/components/ui/skeletons";
import {
  assignMinistryAction,
  createMinistryAction,
  deleteMinistryAction,
  removeMinistryAssignmentAction,
} from "@/app/admin/membros/actions";
import { requireAdmin } from "@/lib/auth/session";
import { getAdminMembersData } from "@/lib/admin/members";
import { buildPaginationHref, paginate, parsePageParam } from "@/lib/pagination";
import { cn } from "@/lib/utils";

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
  const { members, allMinistries } = await getAdminMembersData();
  const result = paginate(members, page, PAGE_SIZE);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Membros e ministérios"
        description="Gerir papéis, ministérios e consultar instrumentos dos membros."
      />

      <section aria-label="Ministérios" className="space-y-3">
        <h2 className="section-title">Ministérios</h2>
        <div className="surface space-y-4 p-5">
          <form
            action={createMinistryAction}
            className="flex flex-col gap-2 sm:flex-row"
          >
            <input
              name="name"
              required
              maxLength={80}
              placeholder="Nome do ministério"
              aria-label="Nome do novo ministério"
              className={cn(fieldClassName, "sm:flex-1")}
            />
            <button type="submit" className="btn btn-primary shrink-0">
              <Plus className="size-4" aria-hidden="true" />
              Adicionar
            </button>
          </form>
          {allMinistries.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhum ministério criado ainda.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {allMinistries.map((item) => (
                <form key={item.id} action={deleteMinistryAction}>
                  <input type="hidden" name="ministryId" value={item.id} />
                  <button
                    type="submit"
                    aria-label={`Remover ministério ${item.name}`}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-secondary px-3.5 text-xs font-medium text-secondary-foreground transition-colors hover:border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
                  >
                    {item.name}
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </button>
                </form>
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
          <span className="chip font-mono tabular-nums">{members.length}</span>
        </div>
        <div className="stagger-enter space-y-3">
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
                    />
                    <MemberResetPasswordForm
                      userId={member.id}
                      memberName={member.name}
                    />
                    {member.id !== admin.id ? (
                      <MemberDeleteForm
                        userId={member.id}
                        memberName={member.name}
                      />
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
                  {member.ministries.map((item) => (
                    <form
                      key={item.id}
                      action={removeMinistryAssignmentAction}
                    >
                      <input type="hidden" name="userId" value={member.id} />
                      <input type="hidden" name="ministryId" value={item.id} />
                      <button
                        type="submit"
                        aria-label={`Remover ${item.name} de ${member.name}`}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-accent px-3.5 text-xs font-medium text-accent-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                      >
                        {item.name}
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </button>
                    </form>
                  ))}
                  {availableMinistries.length > 0 ? (
                    <form
                      action={assignMinistryAction}
                      className="flex w-full items-center gap-2 sm:w-auto"
                    >
                      <input type="hidden" name="userId" value={member.id} />
                      <select
                        name="ministryId"
                        required
                        aria-label={`Ministério para ${member.name}`}
                        className="h-11 min-w-0 flex-1 rounded-lg border border-input bg-background pl-3 text-xs sm:flex-none"
                      >
                        <option value="">Adicionar ministério</option>
                        {availableMinistries.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="submit"
                        className="btn btn-outline btn-sm shrink-0"
                      >
                        Adicionar
                      </button>
                    </form>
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
