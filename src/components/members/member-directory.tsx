import Link from "next/link";
import { ChevronRight, Music2, Pencil, UsersRound } from "lucide-react";
import { AvatarMotion } from "@/components/avatar/avatar-motion";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { ORGANIZATION_ROLE_LABELS } from "@/lib/organizations/labels";
import type { OrganizationRole } from "@/lib/organizations/context";
import type {
  MinistryMember,
  MinistryMemberProfile,
} from "@/lib/members/queries";

function roleLabel(role: OrganizationRole): string {
  return ORGANIZATION_ROLE_LABELS[role] ?? role;
}

function formatMemberSince(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const formatted = new Intl.DateTimeFormat("pt-PT", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

function InstrumentSummary({ instruments }: { instruments: string[] }) {
  if (instruments.length === 0) {
    return (
      <span className="text-muted-foreground">Sem instrumentos definidos</span>
    );
  }
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5">
      <Music2 className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
      <span className="truncate">{instruments.join(" · ")}</span>
    </span>
  );
}

export function MembersDirectory({
  members,
  currentUserId,
  ministryName,
}: {
  members: MinistryMember[];
  currentUserId: string;
  ministryName: string;
}) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Membros"
        description={`Conheça os membros de ${ministryName}: avatar, papel e instrumentos. O email não é partilhado.`}
        badge={
          <span className="chip bg-accent text-accent-foreground">
            <UsersRound className="size-3.5" aria-hidden="true" />
            {members.length}
          </span>
        }
      />

      {members.length === 0 ? (
        <EmptyState
          icon={UsersRound}
          title="Ainda sem membros neste ministério"
          description={`Quando houver membros associados a ${ministryName}, os perfis aparecem aqui.`}
        />
      ) : (
        <section
          aria-label="Membros do ministério"
          className="surface overflow-hidden"
        >
          <ul className="divide-y divide-border">
            {members.map((member) => {
              const isSelf = member.id === currentUserId;
              return (
                <li key={member.id}>
                  <Link
                    href={`/membros/${member.id}`}
                    prefetch
                    className="group flex min-h-20 items-center gap-3 px-4 py-3 transition-colors hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-5"
                  >
                    <AvatarMotion
                      config={member.avatar}
                      name={member.name}
                      size={56}
                      decorative
                      containerClassName="shrink-0"
                      className="h-auto w-14 shrink-0 transition-transform duration-200 group-hover:scale-[1.03]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex min-w-0 items-center gap-2">
                        <p className="truncate text-sm font-semibold">
                          {member.name}
                        </p>
                        {isSelf ? (
                          <span className="chip shrink-0 bg-accent px-2 py-0.5 text-[10px] text-accent-foreground">
                            Você
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {roleLabel(member.role)}
                      </p>
                      {member.bio ? (
                        <p className="mt-0.5 line-clamp-1 text-xs leading-relaxed text-muted-foreground">
                          {member.bio}
                        </p>
                      ) : null}
                      <p className="mt-1.5 min-w-0 text-xs text-muted-foreground">
                        <InstrumentSummary instruments={member.instruments} />
                      </p>
                    </div>
                    <ChevronRight
                      className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

export function MemberProfileView({
  member,
  isSelf,
}: {
  member: MinistryMemberProfile;
  isSelf: boolean;
}) {
  const joinedLabel = formatMemberSince(member.joinedAt);
  return (
    <div className="space-y-6">
      <PageHeader
        back={{ href: "/membros", label: "Membros" }}
        badge={
          isSelf ? (
            <span className="chip bg-accent text-accent-foreground">Você</span>
          ) : undefined
        }
        title={member.name}
        description={`${roleLabel(member.role)} · ${member.ministryName}`}
        actions={
          isSelf ? (
            <Link
              href="/perfil/avatar"
              prefetch
              className="btn btn-brand btn-sm"
            >
              <Pencil className="size-3.5" aria-hidden="true" />
              Editar avatar
            </Link>
          ) : undefined
        }
      />

      {member.bio ? (
        <p className="max-w-prose text-sm leading-relaxed text-foreground">
          {member.bio}
        </p>
      ) : null}

      <section
        aria-label="Avatar e instrumentos"
        className="surface grid gap-5 p-5 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] sm:items-center sm:p-6"
      >
        <div className="mx-auto flex w-full max-w-[220px] items-center justify-center rounded-2xl bg-[radial-gradient(circle_at_50%_35%,var(--accent),transparent_72%)] px-3 py-2 sm:max-w-none">
          <AvatarMotion
            config={member.avatar}
            name={member.name}
            size={260}
            animateIdle
            className="h-auto w-full max-w-[210px]"
          />
        </div>

        <dl className="divide-y divide-border">
          <div className="grid gap-1 py-3 first:pt-0 sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:items-baseline sm:gap-3">
            <dt className="meta-label">Ministério</dt>
            <dd className="text-sm font-medium">{member.ministryName}</dd>
          </div>
          <div className="grid gap-1 py-3 sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:items-baseline sm:gap-3">
            <dt className="meta-label">Papel</dt>
            <dd className="text-sm font-medium">{roleLabel(member.role)}</dd>
          </div>
          {joinedLabel ? (
            <div className="grid gap-1 py-3 sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:items-baseline sm:gap-3">
              <dt className="meta-label">Membro desde</dt>
              <dd className="font-mono text-sm tabular-nums">{joinedLabel}</dd>
            </div>
          ) : null}
          <div className="grid gap-2 py-3 last:pb-0 sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:items-start sm:gap-3">
            <dt className="meta-label pt-0.5">Instrumentos</dt>
            <dd>
              {member.instruments.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Ainda não definiu instrumentos ou habilidades.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {member.instruments.map((instrument) => (
                    <span
                      key={instrument}
                      className="inline-flex min-h-8 items-center rounded-full bg-accent px-3 text-xs font-medium text-accent-foreground"
                    >
                      {instrument}
                    </span>
                  ))}
                </div>
              )}
            </dd>
          </div>
        </dl>
      </section>

      <p className="text-xs leading-relaxed text-muted-foreground">
        Perfil visível apenas aos membros de {member.ministryName}. O email não
        é partilhado neste diretório.
      </p>
    </div>
  );
}
