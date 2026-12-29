import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { PublicShell } from "@/components/sharing/public-shell";
import { parseServerEnv } from "@/lib/env";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata(
  "Privacidade",
  "Como o Cântico trata dados pessoais, prazos de retenção e subcontratantes.",
);

export default function PrivacyPage() {
  const env = parseServerEnv();

  return (
    <PublicShell>
      <div className="space-y-8">
        <PageHeader
          badge={
            <span className="chip bg-accent text-accent-foreground">
              Privacidade
            </span>
          }
          title="Privacidade e tratamento de dados"
          meta={
            <p className="text-sm text-muted-foreground">
              Informação sobre os dados pessoais tratados nesta instalação do
              Cântico.
            </p>
          }
        />

        <article className="surface divide-y divide-border">
          <section
            aria-labelledby="finalidade"
            className="space-y-2 p-5 sm:p-6"
          >
            <h2 id="finalidade" className="section-title">
              Finalidade
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Os dados são usados para gerir organizações e suborganizações,
              repertório, eventos, ensaios, escalas, sugestões de louvores,
              avatares de músico, avisos, dízimos e ofertas e notificações do
              ministério de louvor. O acesso é apenas por convite ou aprovação
              de um administrador.
            </p>
          </section>

          <section aria-labelledby="dados" className="space-y-2 p-5 sm:p-6">
            <h2 id="dados" className="section-title">
              Dados tratados
            </h2>
            <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted-foreground">
              <li>
                Nome, email, papel na organização e organizações ou
                suborganizações a que pertence.
              </li>
              <li>
                Preferências de perfil, descrição curta (até 100 caracteres),
                tags de instrumentos, tons preferidos e preferências de tema
                guardadas localmente no dispositivo.
              </li>
              <li>
                Avatar de músico: opções de aparência, roupa, acessórios e
                instrumento escolhidas pelo próprio membro, visíveis aos membros
                do mesmo ministério no diretório de membros, sem email.
              </li>
              <li>
                Participações em eventos e escalas, incluindo atribuições,
                disponibilidade ou indisponibilidade indicada pelo próprio
                membro.
              </li>
              <li>
                Presença online: a última atividade é atualizada enquanto a
                aplicação está visível. A contagem é visível para os membros e
                os nomes apenas para líderes e administradores.
              </li>
              <li>
                Sugestões de louvores: título, artista, link, nota, autor e
                data, visíveis para a organização e apagáveis por líderes ou
                administradores.
              </li>
              <li>
                Inscrições push do dispositivo, limitadas ao identificador
                técnico necessário para entregar notificações, e registos de
                envio.
              </li>
              <li>
                Logo e favicon da organização enviados por administradores e
                guardados em armazenamento de imagens S3-compatible.
              </li>
              <li>
                Registos de auditoria de ações administrativas, sem tokens,
                palavras-passe, chaves ou corpos de email.
              </li>
              <li>
                Dados locais de navegação: cookie de sessão, cookie da
                organização ativa, tema, última aba, estado dos primeiros passos
                ignorados, rascunho local do avatar e cópias offline de eventos
                e repertório no IndexedDB. O estado dos primeiros passos, o
                rascunho do avatar, a última aba e os dados offline são limpos
                no logout ou pelo botão próprio em /perfil.
              </li>
            </ul>
          </section>

          <section
            aria-labelledby="subcontratantes"
            className="space-y-2 p-5 sm:p-6"
          >
            <h2 id="subcontratantes" className="section-title">
              Categorias de subcontratantes
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Consoante a infraestrutura escolhida para esta instalação, o
              tratamento pode envolver prestadores nas seguintes categorias:
            </p>
            <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted-foreground">
              <li>Alojamento da aplicação web.</li>
              <li>
                Alojamento da base de dados, do worker de notificações e do
                Redis de rate limiting.
              </li>
              <li>Armazenamento de imagens S3-compatible.</li>
              <li>
                Envio de emails de convite e recuperação de palavra-passe.
              </li>
            </ul>
          </section>

          <section aria-labelledby="prazos" className="space-y-2 p-5 sm:p-6">
            <h2 id="prazos" className="section-title">
              Prazos de conservação
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Os registos de envio de notificações e os jobs em estados
              terminais são apagados após {env.NOTIFICATION_RETENTION_DAYS}{" "}
              dias. Os registos de auditoria são apagados após{" "}
              {env.AUDIT_RETENTION_DAYS} dias. O Redis guarda apenas contadores
              temporários de rate limiting, sem persistência. As sugestões de
              louvores ficam guardadas até serem apagadas por um líder ou
              administrador. O registo de presença é atualizado enquanto a
              sessão está ativa e eliminado com a conta.
            </p>
          </section>

          <section aria-labelledby="direitos" className="space-y-2 p-5 sm:p-6">
            <h2 id="direitos" className="section-title">
              Os seus dados
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Em{" "}
              <Link href="/perfil" className="underline underline-offset-4">
                /perfil
              </Link>{" "}
              pode exportar os seus dados pessoais em JSON, incluindo perfil,
              avatar, descrição, tags, ministérios, preferências musicais,
              participações em eventos, inscrições push, sugestões e última
              presença. A eliminação ou anonimização de outros dados é feita por
              um administrador, mantendo apenas o identificador necessário para
              a integridade do histórico e da auditoria.
            </p>
          </section>

          <section aria-labelledby="contacto" className="space-y-2 p-5 sm:p-6">
            <h2 id="contacto" className="section-title">
              Contacto do responsável
            </h2>
            {env.PRIVACY_CONTACT_EMAIL ? (
              <p className="text-sm leading-relaxed text-muted-foreground">
                Para exercer os seus direitos, contacte{" "}
                <a
                  href={`mailto:${env.PRIVACY_CONTACT_EMAIL}`}
                  className="underline underline-offset-4"
                >
                  {env.PRIVACY_CONTACT_EMAIL}
                </a>
                .
              </p>
            ) : (
              <p className="text-sm leading-relaxed text-muted-foreground">
                Contacte o administrador da instalação para exercer os seus
                direitos sobre os dados pessoais.
              </p>
            )}
          </section>
        </article>
      </div>
    </PublicShell>
  );
}
