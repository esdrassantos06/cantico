"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Building2,
  CornerDownRight,
  Crown,
  Plus,
  UserPlus,
  Users,
} from "lucide-react";
import { SelectMenu } from "@/components/ui/select-menu";
import { MinistryIcon } from "@/components/organizations/ministry-icon";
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
import type { MemberAdminView } from "@/lib/admin/members";
import { ORGANIZATION_ROLE_LABELS } from "@/lib/organizations/labels";
import type { MinistryIconKey } from "@/lib/organizations/ministry-icons";
import { SPRING_SNAPPY } from "@/lib/motion";
import { cn } from "@/lib/utils";

type Suborganization = {
  id: string;
  name: string;
  ministryType?: string;
  ministryIcon?: MinistryIconKey;
};

function roleLabel(role: string): string {
  return (
    ORGANIZATION_ROLE_LABELS[role as keyof typeof ORGANIZATION_ROLE_LABELS] ??
    role
  );
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return `${first}${last}`.toUpperCase();
}

function MemberSummary({
  member,
  highlighted = false,
}: {
  member: MemberAdminView;
  highlighted?: boolean;
}) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <span
        className={cn(
          "inline-flex size-10 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ring-1",
          highlighted
            ? "bg-primary text-primary-foreground ring-primary/20"
            : "bg-primary/10 text-primary ring-primary/15",
        )}
        aria-hidden="true"
      >
        {getInitials(member.name)}
      </span>
      <div className="min-w-0 space-y-1">
        <h4 className="truncate text-[15px] font-semibold tracking-[-0.01em]">
          {member.name}
        </h4>
        <p className="truncate text-xs text-muted-foreground">{member.email}</p>
        {member.tags.length > 0 ? (
          <div className="flex flex-wrap gap-1 pt-0.5">
            {member.tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-secondary-foreground"
              >
                {tag}
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function OrganizationTags({
  ministries,
}: {
  ministries: { id: string; name: string }[];
}) {
  if (ministries.length === 0) {
    return (
      <p className="text-[11px] text-muted-foreground">
        Sem suborganização associada.
      </p>
    );
  }
  return (
    <div className="flex flex-wrap gap-1.5">
      {ministries.map((item) => (
        <span
          key={item.id}
          className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-accent px-2.5 py-0.5 text-[11px] font-medium text-accent-foreground"
        >
          <CornerDownRight className="size-3" aria-hidden="true" />
          {item.name}
        </span>
      ))}
    </div>
  );
}

export function MembersAdminClient({
  adminId,
  adminRole,
  organizationName,
  members,
  suborganizations,
}: {
  adminId: string;
  adminRole: string;
  organizationName: string;
  members: MemberAdminView[];
  suborganizations: Suborganization[];
}) {
  const reducedMotion = useReducedMotion();
  const [selectedOrg, setSelectedOrg] = useState<string>("root");
  const [subFilter, setSubFilter] = useState<string>("all");
  const masters = useMemo(
    () => members.filter((member) => member.role === "master"),
    [members],
  );
  const rootMembers = members;
  const isMaster = adminRole === "master";

  const selectedSuborganization =
    suborganizations.find((item) => item.id === selectedOrg) ?? null;

  const rootMembersBySub = useMemo(() => {
    const map = new Map<string, MemberAdminView[]>();
    for (const sub of suborganizations) {
      map.set(
        sub.id,
        rootMembers.filter((member) =>
          member.ministries.some((item) => item.id === sub.id),
        ),
      );
    }
    return map;
  }, [rootMembers, suborganizations]);

  const filteredRootMembers = useMemo(() => {
    if (subFilter === "all") return rootMembers;
    if (subFilter === "none") {
      return rootMembers.filter((member) => member.ministries.length === 0);
    }
    return rootMembers.filter((member) =>
      member.ministries.some((item) => item.id === subFilter),
    );
  }, [rootMembers, subFilter]);

  function renderMemberActions(member: MemberAdminView) {
    return (
      <div className="flex flex-wrap items-start gap-2 sm:flex-col sm:items-end">
        <MemberRoleForm
          userId={member.id}
          memberName={member.name}
          role={member.role}
          canAssignMaster={isMaster}
        />
        <MemberResetPasswordForm userId={member.id} memberName={member.name} />
        {member.id !== adminId ? (
          <>
            <MemberAnonymizeForm userId={member.id} memberName={member.name} />
            <MemberDeleteForm userId={member.id} memberName={member.name} />
          </>
        ) : null}
      </div>
    );
  }

  function renderRootMemberCard(member: MemberAdminView) {
    return (
      <article className="group space-y-3 rounded-2xl border border-border bg-card p-4 transition-[border-color,box-shadow] duration-200 hover:border-ring/30 hover:shadow-[0_12px_30px_-24px_rgb(var(--shadow-color)/0.4)]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-2.5">
            <MemberSummary
              member={member}
              highlighted={member.role === "master"}
            />
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-medium text-secondary-foreground">
                {roleLabel(member.role)}
              </span>
              {member.role === "master" ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-0.5 text-[10px] font-medium text-accent-foreground">
                  <Crown className="size-3" aria-hidden="true" />
                  Acesso global
                </span>
              ) : null}
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                Suborganizações
              </p>
              <OrganizationTags ministries={member.ministries} />
            </div>
          </div>
          {renderMemberActions(member)}
        </div>
      </article>
    );
  }

  return (
    <div className="space-y-4">
      <section
        aria-label="Escolher organização"
        className="surface space-y-3 p-4 sm:p-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="w-full space-y-1.5 sm:max-w-md">
            <label
              htmlFor="members-org-select"
              className="flex items-center gap-2 text-xs font-semibold"
            >
              <Building2
                className="size-3.5 text-muted-foreground"
                aria-hidden="true"
              />
              Ver membros de
            </label>
            <SelectMenu
              id="members-org-select"
              value={selectedOrg}
              onValueChange={(value) => {
                setSelectedOrg(value);
                setSubFilter("all");
              }}
              ariaLabel="Escolher organização ou suborganização"
              options={[
                {
                  value: "root",
                  label: `${organizationName} · Organização principal`,
                  description: `${rootMembers.length} ${
                    rootMembers.length === 1 ? "membro" : "membros"
                  } no total`,
                  icon: <Building2 className="size-3.5" />,
                },
                ...suborganizations.map((sub) => ({
                  value: sub.id,
                  label: sub.name,
                  description: `Suborganização de ${organizationName} · ${
                    rootMembersBySub.get(sub.id)?.length ?? 0
                  } ${
                    (rootMembersBySub.get(sub.id)?.length ?? 0) === 1
                      ? "membro"
                      : "membros"
                  }`,
                  icon: (
                    <MinistryIcon
                      icon={sub.ministryIcon}
                      className="size-3.5"
                    />
                  ),
                })),
                {
                  value: "master",
                  label: "Admin master",
                  description: `${masters.length} ${
                    masters.length === 1
                      ? "administrador global"
                      : "administradores globais"
                  } · acesso a tudo`,
                  icon: <Crown className="size-3.5" />,
                },
              ]}
            />
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={selectedOrg}
              initial={reducedMotion ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={{ duration: reducedMotion ? 0 : 0.18 }}
              className="text-xs leading-relaxed text-muted-foreground sm:max-w-xs sm:text-right"
            >
              {selectedSuborganization
                ? `A mostrar ${rootMembersBySub.get(selectedSuborganization.id)?.length ?? 0} membros associados a ${selectedSuborganization.name}.`
                : selectedOrg === "master"
                  ? "A mostrar administradores com acesso global, independente da organização."
                  : "A mostrar todos os membros da organização principal. As tags indicam as suborganizações de cada um."}
            </motion.p>
          </AnimatePresence>
        </div>
      </section>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={selectedOrg}
          initial={reducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
          transition={
            reducedMotion
              ? { duration: 0 }
              : { ...SPRING_SNAPPY, opacity: { duration: 0.18 } }
          }
          className="space-y-4"
        >
          {selectedOrg === "root" ? (
            <>
              <section
                aria-label="Membros da organização principal"
                className="surface overflow-hidden"
              >
                <div className="space-y-3 border-b border-border p-4 sm:p-5">
                  <div>
                    <h2 className="text-sm font-semibold">
                      Todos os membros de {organizationName}
                    </h2>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {filteredRootMembers.length} de {rootMembers.length}{" "}
                      {rootMembers.length === 1 ? "membro" : "membros"} da
                      organização principal. Cada membro mostra as
                      suborganizações a que pertence; use os filtros para
                      agrupar.
                    </p>
                  </div>
                  <div
                    role="group"
                    aria-label="Filtrar membros por suborganização"
                    className="flex flex-wrap gap-2"
                  >
                    <button
                      type="button"
                      aria-pressed={subFilter === "all"}
                      onClick={() => setSubFilter("all")}
                      className={cn(
                        "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors",
                        subFilter === "all"
                          ? "border-primary/40 bg-accent text-accent-foreground"
                          : "border-border bg-background text-muted-foreground hover:bg-secondary",
                      )}
                    >
                      Todos
                      <span className="font-mono tabular-nums opacity-70">
                        {rootMembers.length}
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={subFilter === "none"}
                      onClick={() => setSubFilter("none")}
                      className={cn(
                        "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors",
                        subFilter === "none"
                          ? "border-primary/40 bg-accent text-accent-foreground"
                          : "border-border bg-background text-muted-foreground hover:bg-secondary",
                      )}
                    >
                      Sem suborganização
                      <span className="font-mono tabular-nums opacity-70">
                        {
                          rootMembers.filter(
                            (member) => member.ministries.length === 0,
                          ).length
                        }
                      </span>
                    </button>
                    {suborganizations.map((sub) => {
                      const active = subFilter === sub.id;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setSubFilter(sub.id)}
                          className={cn(
                            "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors",
                            active
                              ? "border-primary/40 bg-accent text-accent-foreground"
                              : "border-border bg-background text-muted-foreground hover:bg-secondary",
                          )}
                        >
                          <CornerDownRight
                            className="size-3"
                            aria-hidden="true"
                          />
                          {sub.name}
                          <span className="font-mono tabular-nums opacity-70">
                            {rootMembersBySub.get(sub.id)?.length ?? 0}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="space-y-3 bg-background/40 p-4 sm:p-5">
                  {filteredRootMembers.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-border bg-card px-4 py-5 text-sm text-muted-foreground">
                      {subFilter === "all"
                        ? "Nenhum membro na organização principal."
                        : "Nenhum membro corresponde a este filtro."}
                    </p>
                  ) : (
                    filteredRootMembers.map(renderRootMemberCard)
                  )}
                </div>
              </section>

              <section aria-label="Suborganizações" className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="section-title">Suborganizações</h2>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Áreas dentro de {organizationName}. Crie uma nova ou abra
                      uma existente para adicionar ou remover membros.
                    </p>
                  </div>
                  <span className="chip font-mono tabular-nums">
                    {suborganizations.length}
                  </span>
                </div>

                <div className="surface space-y-3 p-4 sm:p-5">
                  <p className="flex items-center gap-1.5 text-xs font-medium">
                    <Plus className="size-3.5" aria-hidden="true" />
                    Nova suborganização
                  </p>
                  <MinistryCreateForm />
                </div>

                {suborganizations.length === 0 ? (
                  <div className="surface px-4 py-6 text-center">
                    <p className="text-sm text-muted-foreground">
                      Ainda não existem suborganizações em {organizationName}.
                      Crie a primeira acima e depois abra-a para adicionar
                      membros.
                    </p>
                  </div>
                ) : (
                  <div className="surface divide-y divide-border">
                    {suborganizations.map((sub) => {
                      const count = rootMembersBySub.get(sub.id)?.length ?? 0;
                      return (
                        <div
                          key={sub.id}
                          className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span
                              className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground"
                              aria-hidden="true"
                            >
                              <CornerDownRight className="size-4" />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium">
                                {sub.name}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {count} {count === 1 ? "membro" : "membros"}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedOrg(sub.id)}
                            className="btn btn-secondary btn-sm shrink-0"
                          >
                            <Users className="size-3.5" aria-hidden="true" />
                            Abrir suborganização
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          ) : null}

          {selectedSuborganization ? (
            <section
              aria-label={`Suborganização ${selectedSuborganization.name}`}
              className="surface overflow-hidden"
            >
              <div className="space-y-1 border-b border-border p-4 sm:p-5">
                <h2 className="text-sm font-semibold">
                  {selectedSuborganization.name}
                </h2>
                <p className="text-xs text-muted-foreground">
                  Suborganização de {organizationName}. Membros aqui associados
                  recebem esta tag na organização principal.
                </p>
              </div>
              <div className="space-y-4 bg-background/40 p-4 sm:p-5">
                {(() => {
                  const assigned = rootMembers.filter((member) =>
                    member.ministries.some(
                      (item) => item.id === selectedSuborganization.id,
                    ),
                  );
                  const available = rootMembers.filter(
                    (member) =>
                      !member.ministries.some(
                        (item) => item.id === selectedSuborganization.id,
                      ),
                  );
                  return (
                    <>
                      <div className="space-y-3">
                        <h3 className="flex items-center gap-1.5 text-xs font-semibold">
                          <Users className="size-3.5" aria-hidden="true" />
                          Membros em {selectedSuborganization.name}
                          <span className="font-mono font-normal text-muted-foreground">
                            {assigned.length}
                          </span>
                        </h3>
                        {assigned.length === 0 ? (
                          <p className="rounded-xl border border-dashed border-border bg-card px-4 py-4 text-sm text-muted-foreground">
                            Ainda não há membros em{" "}
                            {selectedSuborganization.name}. Escolha um membro da
                            organização principal abaixo para o associar a esta
                            suborganização.
                          </p>
                        ) : (
                          assigned.map((member) => (
                            <div
                              key={member.id}
                              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3.5"
                            >
                              <div className="min-w-0 space-y-1.5">
                                <MemberSummary member={member} />
                                <span className="inline-flex items-center rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-medium text-secondary-foreground">
                                  {roleLabel(member.role)}
                                </span>
                              </div>
                              <MinistryUnassignForm
                                userId={member.id}
                                memberName={member.name}
                                ministryId={selectedSuborganization.id}
                                ministryName={selectedSuborganization.name}
                              />
                            </div>
                          ))
                        )}
                      </div>

                      {available.length > 0 ? (
                        <div className="space-y-2 border-t border-border pt-4">
                          <div className="space-y-0.5">
                            <h3 className="flex items-center gap-1.5 text-xs font-semibold">
                              <UserPlus
                                className="size-3.5"
                                aria-hidden="true"
                              />
                              Adicionar membros a {selectedSuborganization.name}
                            </h3>
                            <p className="text-[11px] leading-relaxed text-muted-foreground">
                              Escolha um membro da organização principal para o
                              associar a esta suborganização.
                            </p>
                          </div>
                          <div className="space-y-2">
                            {available.map((member) => (
                              <div
                                key={member.id}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-border p-3"
                              >
                                <MemberSummary member={member} />
                                <MinistryAssignForm
                                  userId={member.id}
                                  memberName={member.name}
                                  availableMinistries={[
                                    selectedSuborganization,
                                  ]}
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : null}

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                        <p className="text-xs text-muted-foreground">
                          Remover a suborganização remove também as associações
                          dos membros.
                        </p>
                        <MinistryDeleteForm
                          ministryId={selectedSuborganization.id}
                          name={selectedSuborganization.name}
                        />
                      </div>
                    </>
                  );
                })()}
              </div>
            </section>
          ) : null}

          {selectedOrg === "master" ? (
            <section
              aria-label="Admin master"
              className="surface overflow-hidden"
            >
              <div className="space-y-1 border-b border-border p-4 sm:p-5">
                <h2 className="flex items-center gap-2 text-sm font-semibold">
                  <Crown className="size-4 text-primary" aria-hidden="true" />
                  Admin master
                </h2>
                <p className="text-xs text-muted-foreground">
                  {masters.length}{" "}
                  {masters.length === 1
                    ? "administrador global"
                    : "administradores globais"}{" "}
                  · acesso independente da organização ou suborganização.
                  {isMaster
                    ? " Remover o papel aqui retira o acesso global."
                    : " Apenas um admin master pode alterar estes papéis."}
                </p>
              </div>
              <div className="space-y-3 bg-background/40 p-4 sm:p-5">
                {masters.map((member) => (
                  <article
                    key={member.id}
                    className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border bg-card p-4"
                  >
                    <MemberSummary member={member} />
                    <div className="flex flex-wrap items-start gap-2 sm:flex-col sm:items-end">
                      {isMaster ? (
                        <MemberRoleForm
                          userId={member.id}
                          memberName={member.name}
                          role={member.role}
                          canAssignMaster
                        />
                      ) : null}
                      <MemberResetPasswordForm
                        userId={member.id}
                        memberName={member.name}
                      />
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ) : null}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
