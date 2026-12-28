import { Suspense } from "react";
import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import { and, count, eq, isNotNull } from "drizzle-orm";
import {
  Building2,
  CalendarPlus,
  Mail,
  Music2,
  Tags,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { InstallationSettingsForm } from "@/components/admin/installation-settings-form";
import { GivingSettingsForm } from "@/components/admin/giving-settings-form";
import { OrganizationIdentityForm } from "@/components/admin/organization-identity-form";
import { OnboardingPanel } from "@/components/admin/onboarding-panel";
import { TagManager } from "@/components/repertoire/tag-manager";
import { PageHeader } from "@/components/ui/page-header";
import { EventsPageSkeleton } from "@/components/ui/skeletons";
import { requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import {
  event,
  invitation,
  organization,
  organizationMember,
  song,
} from "@/lib/db/schema";
import { parsePublicEnv, parseServerEnv } from "@/lib/env";
import { buildOrganizationPageMetadata } from "@/lib/organization-metadata";
import { getSongTags } from "@/lib/repertoire/queries";
import { getOrganizationSettings } from "@/lib/settings/installation";
import { getHomeSettings } from "@/lib/home/settings";

export async function generateMetadata(): Promise<Metadata> {
  return buildOrganizationPageMetadata(
    "Configurações",
    "Definições da organização, configuração inicial e tags do repertório.",
  );
}

async function ConfiguracoesView() {
  "use cache: private";
  cacheLife("minutes");

  const admin = await requireAdmin();
  const env = parseServerEnv();
  const publicEnv = parsePublicEnv();
  const db = getDb();
  const [
    settings,
    homeSettings,
    brandRows,
    tags,
    memberCount,
    songCount,
    eventCount,
    subCount,
    inviteCount,
  ] = await Promise.all([
    getOrganizationSettings(admin.organizationId),
    getHomeSettings(admin.organizationId),
    db
      .select({
        name: organization.name,
        logoSmallUrl: organization.logoSmallUrl,
        logoLargeUrl: organization.logoLargeUrl,
        faviconUrl: organization.faviconUrl,
        logoSmallInvertTheme: organization.logoSmallInvertTheme,
        logoLargeInvertTheme: organization.logoLargeInvertTheme,
        hideBrandName: organization.hideBrandName,
      })
      .from(organization)
      .where(eq(organization.id, admin.organizationId))
      .limit(1),
    getSongTags(admin.organizationId),
    db
      .select({ value: count() })
      .from(organizationMember)
      .where(eq(organizationMember.organizationId, admin.organizationId)),
    db
      .select({ value: count() })
      .from(song)
      .where(eq(song.organizationId, admin.organizationId)),
    db
      .select({ value: count() })
      .from(event)
      .where(eq(event.organizationId, admin.organizationId)),
    db
      .select({ value: count() })
      .from(organization)
      .where(eq(organization.parentId, admin.organizationId)),
    db
      .select({ value: count() })
      .from(invitation)
      .where(
        and(
          eq(invitation.organizationId, admin.organizationId),
          isNotNull(invitation.acceptedAt),
        ),
      ),
  ]);

  const organizationName =
    admin.organizations.find((item) => item.id === admin.organizationId)
      ?.name ?? admin.organizationName;
  const completed = Boolean(settings.onboardingCompletedAt);
  const steps = [
    {
      label: "Confirmar dados da organização",
      description: "Nome, tipo e módulos das suborganizações.",
      href: "/admin/organizacoes",
      done: true,
    },
    {
      label: "Organizar suborganizações",
      description: "Louvor, Diaconia, Kids ou outras áreas da organização.",
      href: "/admin/membros",
      done: subCount[0]?.value > 0,
      optional: true,
    },
    {
      label: "Adicionar membros",
      description: "Convide a equipa por email ou aprove novos membros.",
      href: "/admin/membros",
      done:
        (memberCount[0]?.value ?? 0) > 1 || (inviteCount[0]?.value ?? 0) > 0,
    },
    {
      label: "Adicionar músicas",
      description: "Crie o repertório oficial ou importe playlists.",
      href: "/repertorio",
      done: (songCount[0]?.value ?? 0) > 0,
    },
    {
      label: "Criar o primeiro evento",
      description: "Agende um culto, ensaio ou outro encontro.",
      href: "/eventos/novo",
      done: (eventCount[0]?.value ?? 0) > 0,
    },
  ];
  const doneSteps = steps.filter((step) => step.done).length;

  const envRows = [
    { label: "Fuso horário", value: env.APP_TIMEZONE },
    { label: "Horário padrão do ambiente", value: env.DEFAULT_EVENT_TIME },
    {
      label: "Retenção de auditoria",
      value: `${env.AUDIT_RETENTION_DAYS} dias`,
    },
    {
      label: "Retenção de notificações",
      value: `${env.NOTIFICATION_RETENTION_DAYS} dias`,
    },
    { label: "Email remetente", value: env.EMAIL_FROM ?? "Não configurado" },
    {
      label: "Envio de email",
      value: env.BREVO_API_KEY ? "Configurado" : "Não configurado",
    },
    {
      label: "Rate limit distribuído",
      value: env.REDIS_URL ? "Configurado" : "Em memória",
    },
    {
      label: "Notificações push",
      value: publicEnv.NEXT_PUBLIC_VAPID_PUBLIC_KEY
        ? "Configuradas (envio pelo worker)"
        : "Não configuradas",
    },
    {
      label: "Contacto de privacidade",
      value: env.PRIVACY_CONTACT_EMAIL ?? "Não configurado",
    },
    { label: "Endereço público", value: publicEnv.NEXT_PUBLIC_APP_URL },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Configurações"
        description={`Faça a configuração inicial e ajuste a identidade, os horários, os dízimos e as tags de ${organizationName}.`}
      />

      <OnboardingPanel
        organizationId={admin.organizationId}
        organizationName={organizationName}
        steps={steps}
        doneSteps={doneSteps}
        completed={completed}
        shouldAutoComplete={
          !completed && !settings.onboardingManual && doneSteps === steps.length
        }
      />

      <section
        aria-label="Identidade da organização"
        className="surface space-y-4 p-5 sm:p-6"
      >
        <div>
          <h2 className="section-title">Identidade da organização</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Nome, logos e favicon usados na aplicação e nos links públicos.
          </p>
        </div>
        <OrganizationIdentityForm
          organizationName={brandRows[0]?.name ?? organizationName}
          logoSmallUrl={brandRows[0]?.logoSmallUrl ?? null}
          logoLargeUrl={brandRows[0]?.logoLargeUrl ?? null}
          faviconUrl={brandRows[0]?.faviconUrl ?? null}
          logoSmallInvertTheme={brandRows[0]?.logoSmallInvertTheme ?? "none"}
          logoLargeInvertTheme={brandRows[0]?.logoLargeInvertTheme ?? "none"}
          hideBrandName={brandRows[0]?.hideBrandName ?? false}
        />
      </section>

      <section
        aria-label="Definições da organização"
        className="surface space-y-4 p-5 sm:p-6"
      >
        <div>
          <h2 className="section-title">Definições da organização</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Parâmetros operacionais editáveis para {organizationName}.
          </p>
        </div>
        <InstallationSettingsForm
          defaultEventTime={settings.defaultEventTime}
        />
      </section>

      <section
        aria-label="Dízimos e ofertas"
        className="surface space-y-4 p-5 sm:p-6"
      >
        <div>
          <h2 className="section-title">Dízimos e ofertas</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Opções mostradas na página inicial da organização. Três opções
            padrão, até 10.
          </p>
        </div>
        <GivingSettingsForm initialOptions={homeSettings.givingOptions} />
      </section>

      <section
        aria-label="Tags do repertório"
        className="surface space-y-4 p-5 sm:p-6"
      >
        <div className="flex items-center gap-2">
          <Tags className="size-4 text-primary" aria-hidden="true" />
          <div>
            <h2 className="section-title">Tags do repertório</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Etiquetas para filtrar músicas no repertório e nas pesquisas.
            </p>
          </div>
        </div>
        <TagManager tags={tags} />
      </section>

      <section
        aria-label="Ambiente da instalação"
        className="surface space-y-4 p-5 sm:p-6"
      >
        <div>
          <h2 className="section-title">Ambiente da instalação</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Valores não secretos definidos no servidor. Alterações fazem-se nas
            variáveis de ambiente.
          </p>
        </div>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          {envRows.map((row) => (
            <div
              key={row.label}
              className="rounded-xl border border-border bg-secondary/30 px-3.5 py-2.5"
            >
              <dt className="text-[11px] font-medium text-muted-foreground">
                {row.label}
              </dt>
              <dd className="mt-0.5 wrap-break-word font-mono text-xs">
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          A subscrição push usa a chave pública na app; o envio das notificações
          usa as chaves VAPID do worker no Coolify.
        </p>
        <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Building2 className="size-3.5" aria-hidden="true" />
            {subCount[0]?.value ?? 0} suborganizações
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Users className="size-3.5" aria-hidden="true" />
            {memberCount[0]?.value ?? 0} membros
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Music2 className="size-3.5" aria-hidden="true" />
            {songCount[0]?.value ?? 0} músicas
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CalendarPlus className="size-3.5" aria-hidden="true" />
            {eventCount[0]?.value ?? 0} eventos
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Mail className="size-3.5" aria-hidden="true" />
            {inviteCount[0]?.value ?? 0} convites aceites
          </span>
        </div>
      </section>
    </div>
  );
}

export const instant = false;

export default function AdminSettingsPage() {
  return (
    <AppShell>
      <Suspense fallback={<EventsPageSkeleton />}>
        <ConfiguracoesView />
      </Suspense>
    </AppShell>
  );
}
