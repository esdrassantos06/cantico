import { Suspense } from "react";
import type { Metadata } from "next";
import {Plus, Trash2} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { fieldClassName } from "@/components/ui/form-field";
import { EventsPageSkeleton } from "@/components/ui/skeletons";
import {
  assignMinistryAction,
  createMinistryAction,
  deleteMinistryAction,
  removeMinistryAssignmentAction,
  setUserRoleAction,
} from "@/app/admin/membros/actions";
import { requireAdmin } from "@/lib/auth/session";
import { getAdminMembersData } from "@/lib/admin/members";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Membros" };

async function MembersContent() {
  await requireAdmin();
  const { members, allMinistries } = await getAdminMembersData();

  return (
    <div className="space-y-8">
      <div className="pb-4 border-b border-border space-y-1">
        <h1 className="text-2xl font-semibold tracking-[-0.03em]">
          Membros e ministérios
        </h1>
        <p className="text-sm text-muted-foreground">
          Gerir papéis, ministérios e consultar instrumentos dos membros.
        </p>
      </div>

      <section aria-label="Ministérios" className="space-y-3">
        <h2 className="text-sm font-medium text-muted-foreground">
          Ministérios
        </h2>
        <form action={createMinistryAction} className="flex flex-wrap gap-2">
          <input
            name="name"
            required
            maxLength={80}
            placeholder="Nome do ministério"
            aria-label="Nome do novo ministério"
            className={cn(fieldClassName, "flex-1 min-w-48")}
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-full bg-foreground text-background px-4 text-xs font-medium min-h-11 hover:opacity-90 transition-opacity"
          >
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
                  className="inline-flex items-center gap-2 rounded-full bg-secondary px-3 text-xs font-medium min-h-9 hover:bg-destructive/10 hover:text-destructive transition-colors"
                >
                  {item.name}
                  <Trash2 className="size-3.5" aria-hidden="true" />
                </button>
              </form>
            ))}
          </div>
        )}
      </section>

      <section aria-label="Membros" className="space-y-3">
        <h2 className="text-sm font-medium text-muted-foreground">
          Membros ({members.length})
        </h2>
        <div className="divide-y divide-border">
          {members.map((member) => {
            const availableMinistries = allMinistries.filter(
              (item) => !member.ministries.some((assigned) => assigned.id === item.id),
            );
            return (
              <article key={member.id} className="py-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{member.name}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {member.email}
                    </p>
                    {member.tags.length > 0 ? (
                      <p className="text-xs text-muted-foreground mt-1">
                        {member.tags.join(" · ")}
                      </p>
                    ) : null}
                  </div>
                  <form
                    action={setUserRoleAction}
                    className="flex items-center gap-2"
                  >
                    <input type="hidden" name="userId" value={member.id} />
                    <select
                      name="role"
                      defaultValue={member.role}
                      aria-label={`Papel de ${member.name}`}
                      className="h-10 rounded-lg border border-input bg-background px-2.5 text-xs"
                    >
                      <option value="user">Membro</option>
                      <option value="admin">Administrador</option>
                    </select>
                    <button
                      type="submit"
                      className="rounded-full bg-secondary px-3 text-xs font-medium min-h-10 hover:opacity-80 transition-opacity"
                    >
                      Guardar
                    </button>
                  </form>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {member.ministries.map((item) => (
                    <form key={item.id} action={removeMinistryAssignmentAction}>
                      <input type="hidden" name="userId" value={member.id} />
                      <input type="hidden" name="ministryId" value={item.id} />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 text-xs font-medium min-h-9 text-accent-foreground"
                      >
                        {item.name}
                        <Trash2 className="size-3" aria-hidden="true" />
                      </button>
                    </form>
                  ))}
                  {availableMinistries.length > 0 ? (
                    <form
                      action={assignMinistryAction}
                      className="flex items-center gap-2"
                    >
                      <input type="hidden" name="userId" value={member.id} />
                      <select
                        name="ministryId"
                        required
                        aria-label={`Ministério para ${member.name}`}
                        className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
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
                        className="rounded-full bg-secondary px-3 text-xs font-medium min-h-9 hover:opacity-80 transition-opacity"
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
      </section>
    </div>
  );
}

export default function AdminMembersPage() {
  return (
    <AppShell>
      <Suspense fallback={<EventsPageSkeleton />}>
        <MembersContent />
      </Suspense>
    </AppShell>
  );
}
