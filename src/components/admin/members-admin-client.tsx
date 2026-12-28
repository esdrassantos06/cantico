"use client";

import { useState } from "react";
import {
  Building2,
  ChevronDown,
  CornerDownRight,
  Crown,
  Plus,
  Users,
} from "lucide-react";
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
import { cn } from "@/lib/utils";

type Suborganization = { id: string; name: string };

function roleLabel(role: string): string {
  return (
    ORGANIZATION_ROLE_LABELS[
      role as keyof typeof ORGANIZATION_ROLE_LABELS
    ] ?? role
  );
}

function MemberSummary({ member }: { member: MemberAdminView }) {
  return (
    <div className="min-w-0 space-y-1">
      <h4 className="truncate text-[15px] font-semibold tracking-[-0.01em]">
        {member.name}
      </h4>
      <p className="truncate text-xs text-muted-foreground">{member.email}</p>
      {member.tags.length > 0 ? (
        <p className="pt-0.5 text-xs text-muted-foreground">
          {member.tags.join(" · ")}
        </p>
      ) : null}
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
  const [openSection, setOpenSection] = useState<string | null>(null);
  const masters = members.filter((member) => member.role === "master");
  const rootMembers = members.filter((member) => member.role !== "master");
  const isMaster = adminRole === "master";

  function toggle(section: string) {
    setOpenSection((current) => (current === section ? null : section));
  }

  function sectionButton(section: string, label: string) {
    const open = openSection === section;
    return (
      <button
        type="button"
        onClick={() => toggle(section)}
        aria-expanded={open}
        aria-controls={`section-${section}`}
        className="btn btn-secondary btn-sm shrink-0"
      >
        {open ? "Fechar" : label}
        <ChevronDown
          className={cn(
            "size-3.5 transition-transform duration-200",
            open && "rotate-180",
          )}
          aria-hidden="true"
        />
      </button>
    );
  }

  function renderMemberActions(member: MemberAdminView) {
    return (
      <div className="flex flex-wrap items-start gap-2 sm:flex-col sm:items-end">
        <MemberRoleForm
          userId={member.id}
          memberName={member.name}
          role={member.role}
          canAssignMaster={isMaster}
        />
        <MemberResetPasswordForm
          userId={member.id}
          memberName={member.name}
        />
        {member.id !== adminId ? (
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
    );
  }

  return (
    <div className="space-y-4">
      {masters.length > 0 ? (
        <section aria-label="Admin master" className="surface overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
            <div className="flex min-w-0 items-center gap-3">
              <span
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground"
                aria-hidden="true"
              >
                <Crown className="size-4.5" />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold">Admin master</h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {masters.length}{" "}
                  {masters.length === 1
                    ? "administrador global"
                    : "administradores globais"}{" "}
                  · acesso independente da organização ou suborganização
                </p>
              </div>
            </div>
            {sectionButton("master", "Abrir admin master")}
          </div>
          {openSection === "master" ? (
            <div
              id="section-master"
              className="space-y-3 border-t border-border bg-background/40 p-4 sm:p-5"
            >
              {isMaster ? (
                <p className="text-xs text-muted-foreground">
                  Só um admin master pode alterar o papel de outro admin
                  master. Remover o papel aqui retira o acesso global.
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Apenas um admin master pode alterar estes papéis.
                </p>
              )}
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
          ) : null}
        </section>
      ) : null}

      <section aria-label="Organização principal" className="surface overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground"
              aria-hidden="true"
            >
              <Building2 className="size-4.5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold">
                Organização principal · {organizationName}
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {rootMembers.length}{" "}
                {rootMembers.length === 1 ? "membro" : "membros"} · papéis,
                senha e dados de conta (sem contar admin master)
              </p>
            </div>
          </div>
          {sectionButton("root", "Abrir organização")}
        </div>
        {openSection === "root" ? (
          <div
            id="section-root"
            className="space-y-3 border-t border-border bg-background/40 p-4 sm:p-5"
          >
            {rootMembers.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhum membro na organização principal.
              </p>
            ) : (
              rootMembers.map((member) => (
                <article
                  key={member.id}
                  className="space-y-3 rounded-xl border border-border bg-card p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <MemberSummary member={member} />
                      <p className="text-xs text-muted-foreground">
                        Papel: {roleLabel(member.role)}
                      </p>
                      {member.ministries.length > 0 ? (
                        <p className="text-[11px] text-muted-foreground">
                          Suborganizações:{" "}
                          {member.ministries
                            .map((item) => item.name)
                            .join(", ")}
                        </p>
                      ) : null}
                    </div>
                    {renderMemberActions(member)}
                  </div>
                </article>
              ))
            )}
          </div>
        ) : null}
      </section>

      <section aria-label="Suborganizações" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="section-title">Suborganizações</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Áreas dentro de {organizationName} (por exemplo Louvor, Diaconia
              ou Kids). Abra uma para adicionar ou remover membros.
            </p>
          </div>
          <span className="chip font-mono tabular-nums">
            {suborganizations.length}
          </span>
        </div>

        <div className="surface space-y-3 p-4 sm:p-5">
          <p className="text-xs font-medium">Nova suborganização</p>
          <MinistryCreateForm />
        </div>

        {suborganizations.length === 0 ? (
          <div className="surface px-4 py-6 text-center">
            <p className="text-sm text-muted-foreground">
              Ainda não existem suborganizações em {organizationName}. Crie a
              primeira acima e depois abra-a para adicionar membros.
            </p>
          </div>
        ) : (
          suborganizations.map((suborganization) => {
            const sectionId = `sub-${suborganization.id}`;
            const assigned = members.filter((member) =>
              member.ministries.some(
                (item) => item.id === suborganization.id,
              ),
            );
            const available = members.filter(
              (member) =>
                !member.ministries.some(
                  (item) => item.id === suborganization.id,
                ),
            );
            const open = openSection === sectionId;
            return (
              <article
                key={suborganization.id}
                aria-label={suborganization.name}
                className="surface overflow-hidden"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-secondary-foreground"
                      aria-hidden="true"
                    >
                      <CornerDownRight className="size-4.5" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold">
                        {suborganization.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {assigned.length}{" "}
                        {assigned.length === 1 ? "membro" : "membros"} ·
                        suborganização
                      </p>
                    </div>
                  </div>
                  {sectionButton(sectionId, "Abrir suborganização")}
                </div>

                {open ? (
                  <div
                    id={`section-${sectionId}`}
                    className="space-y-4 border-t border-border bg-background/40 p-4 sm:p-5"
                  >
                    <div className="space-y-3">
                      <h4 className="flex items-center gap-1.5 text-xs font-semibold">
                        <Users className="size-3.5" aria-hidden="true" />
                        Membros nesta suborganização
                      </h4>
                      {assigned.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                          Nenhum membro associado.
                        </p>
                      ) : (
                        assigned.map((member) => (
                          <div
                            key={member.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3.5"
                          >
                            <div className="min-w-0">
                              <MemberSummary member={member} />
                              <p className="mt-1 text-xs text-muted-foreground">
                                {roleLabel(member.role)}
                              </p>
                            </div>
                            <MinistryUnassignForm
                              userId={member.id}
                              memberName={member.name}
                              ministryId={suborganization.id}
                              ministryName={suborganization.name}
                            />
                          </div>
                        ))
                      )}
                    </div>

                    {available.length > 0 ? (
                      <div className="space-y-2 border-t border-border pt-4">
                        <h4 className="flex items-center gap-1.5 text-xs font-semibold">
                          <Plus className="size-3.5" aria-hidden="true" />
                          Adicionar membro
                        </h4>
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
                                availableMinistries={[suborganization]}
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
                        ministryId={suborganization.id}
                        name={suborganization.name}
                      />
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}
