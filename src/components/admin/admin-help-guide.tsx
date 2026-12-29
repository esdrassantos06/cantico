import Link from "next/link";
import {
  BarChart3,
  Bell,
  CircleHelp,
  Building2,
  CalendarClock,
  CalendarDays,
  ChevronRight,
  Crown,
  Home,
  Mail,
  Music2,
  Settings2,
  ShieldCheck,
  Tags,
  Users,
  type LucideIcon,
} from "lucide-react";
import { ORGANIZATION_ROLE_LABELS } from "@/lib/organizations/labels";
import type { OrganizationRole } from "@/lib/organizations/context";

type HelpSection = {
  id: string;
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  audience: string;
  items: string[];
};

type HelpGroup = {
  title: string;
  description: string;
  sections: HelpSection[];
};

const ROLE_SUMMARIES: Record<OrganizationRole, string> = {
  master:
    "Tens acesso global a todas as organizações e suborganizações. Podes gerir qualquer área, criar ou apagar organizações principais e gerir administradores master.",
  admin:
    "Geres a organização ativa: configurações, pessoas, convites, eventos, repertório, ensaios e supervisão. As restantes organizações principais não ficam visíveis.",
  leader:
    "Geres o dia a dia da equipa: eventos, repertório, convites e ensaios do contexto de Louvor. A configuração e a gestão de membros ficam reservadas a administradores.",
  minister:
    "Acompanhas os eventos em que estás escalado, podes propor alterações ao setlist e criar ensaios extraordinários no contexto de Louvor.",
  member:
    "Consultas os eventos publicados, a agenda, o repertório e o teu perfil. Podes indicar indisponibilidade nos eventos em que estás escalado.",
};

const GROUPS: HelpGroup[] = [
  {
    title: "Configuração e acessos",
    description:
      "Definições da organização, identidade visual, pessoas e convites.",
    sections: [
      {
        id: "configuracoes",
        title: "Configurações da organização",
        description:
          "Onde ajustas a identidade, os horários, os dízimos e ofertas, as tags e a configuração inicial.",
        href: "/admin/configuracoes",
        icon: Settings2,
        audience: "Admin e admin master",
        items: [
          "Configuração inicial: guia com passos derivados dos dados reais, concluído automaticamente quando todos os passos estão cumpridos. Podes reabri-lo ou marcá-lo como concluído manualmente.",
          "Identidade da organização: nome visível no cabeçalho, logo pequena para computador, logo grande para telemóvel, favicon, inversão de cores de cada logo por tema e opção de ocultar o nome no cabeçalho.",
          "Definições da organização: horário padrão sugerido para novos eventos.",
          "Dízimos e ofertas: adiciona, edita ou remove opções mostradas na página inicial, até 10 no total. Cada opção precisa de método e dados para aparecer.",
          "Tags do repertório: cria e remove etiquetas com cor para filtrar músicas no repertório e nas pesquisas.",
          "Ambiente da instalação: consulta valores não secretos como fuso horário, retenções, email, Redis, notificações push, contacto de privacidade e endereço público. Estes valores alteram-se nas variáveis de ambiente do servidor.",
          "Versão e estado: consulta o número de suborganizações, membros, músicas, eventos e convites aceites.",
        ],
      },
      {
        id: "organizacoes",
        title: "Organizações e módulos",
        description:
          "Cada igreja, banda ou projeto é uma organização principal; as suborganizações agrupam áreas como Louvor, Diaconia ou Kids.",
        href: "/admin/organizacoes",
        icon: Building2,
        audience: "Admin e admin master",
        items: [
          "Administradores editam a organização principal ativa e as suas suborganizações: nome, tipo, módulos ativos, tipo de ministério e ícone.",
          "Os módulos ativos controlam a navegação e o acesso a Início, Repertório, Eventos, Ensaios, Agenda, Histórico e Notificações. Início está sempre ativo.",
          "O tipo de ministério Louvor ativa Ensaios e Sugestões de louvores. O ícone é apenas visual e aparece na página inicial e nas configurações.",
          "Admin master vê todas as organizações principais, pode criar novas organizações e, quando existe mais do que uma, apagar organizações principais. Também pode apagar suborganizações.",
          "Apagar uma suborganização remove as associações dos membros e os eventos dessa suborganização passam para a organização principal.",
          "Para mudar de contexto, usa o seletor de organização no menu ou abre a organização a partir da página inicial.",
        ],
      },
      {
        id: "membros",
        title: "Membros e suborganizações",
        description:
          "Gere quem pertence à organização, os papéis e as associações às suborganizações.",
        href: "/admin/membros",
        icon: Users,
        audience: "Admin e admin master",
        items: [
          "Consulta todos os membros da organização principal, com avatar, email, papel e suborganizações associadas. Podes filtrar por suborganização ou ver quem não tem suborganização.",
          "Altera o papel de cada membro entre Administrador, Líder, Ministro e Membro. Apenas o admin master pode atribuir o papel Admin master.",
          "Redefine a palavra-passe de um membro através do envio de um email de recuperação.",
          "Anonimiza ou elimina membros. A anonimização mantém o identificador necessário para o histórico e auditoria; a eliminação remove a conta.",
          "Cria suborganizações com nome, tipo de ministério e ícone, e associa ou remove membros de cada suborganização.",
          "Remove suborganizações que já não são necessárias. A ação remove também as associações dos membros.",
          "No separador Admin master, o admin master consulta e gere os administradores com acesso global.",
        ],
      },
      {
        id: "convites",
        title: "Convites e adesões",
        description:
          "Convida pessoas por email ou link, aprova pedidos pendentes e revê quem já pertence à organização.",
        href: "/admin/convites",
        icon: Mail,
        audience: "Líder, admin e admin master",
        items: [
          "Convite por email: o convidado recebe um email e cria acesso imediato ao aceitar. Só administradores e admin master podem convidar novos administradores.",
          "Convite por link: link reutilizável e ilimitado, válido por 1 hora, revogável a qualquer momento. O link só é mostrado na criação; a base guarda apenas o hash.",
          "Quem se regista por link fica pendente e não entra até ser aprovado. Aprovar cria a conta como Membro; rejeitar remove o pedido.",
          "Consulta os convites recentes, revoga convites pendentes e limpa o histórico de convites. Limpar o histórico revoga também os links pendentes.",
          "Podes consultar a lista de membros com avatar, email e papel, paginada.",
        ],
      },
    ],
  },
  {
    title: "Operação diária",
    description:
      "Eventos, repertório, ensaios e tudo o que a equipa usa durante a semana.",
    sections: [
      {
        id: "eventos",
        title: "Eventos e escalas",
        description:
          "Cultos, reuniões e encontros com equipa, setlist, disponibilidade e partilha pública.",
        href: "/eventos",
        icon: CalendarDays,
        audience: "Admin, admin master e líder",
        items: [
          "Cria, edita, duplica, publica, cancela e elimina eventos. Duplicar copia nome, responsável, equipa, atribuições e setlist, mas exige uma nova data.",
          "Define o tipo Culto ou evento ou Reunião. As reuniões aceitam vários tipos em simultâneo, como Reunião Mensal e Ensaio Técnico.",
          "Monta a equipa com membros da organização ou com Convidado(a) sem conta, escolhendo instrumentos e funções. O mesmo membro pode ter várias funções.",
          "Define o setlist com músicas numeradas, Oferta, Ceia e Pós Palavra, respeitando os limites de músicas externas. Reuniões não têm equipa nem atribuições, apenas setlist.",
          "Vê indisponibilidades e substitui membros. O membro escalado pode marcar indisponibilidade num evento publicado futuro.",
          "Muda o estado entre Rascunho, Publicado e Cancelado. Rascunhos ficam visíveis apenas para administradores e líderes; eventos publicados ficam visíveis para a equipa.",
          "Partilha um evento publicado com link público, QR code e calendário ICS. O link pode ser revogado a qualquer momento e só é mostrado na criação.",
          "Imprime o evento e a escala. Eventos cancelados não podem ser reabertos.",
        ],
      },
      {
        id: "repertorio",
        title: "Repertório",
        description:
          "Músicas oficiais e externas, versões, tons, cifras, tags, importação e exportação.",
        href: "/repertorio",
        icon: Music2,
        audience: "Admin, admin master e líder",
        items: [
          "Gere dois bancos independentes: Oficial e Externas. Cada música pode ter várias versões com nome, intérprete, tom, BPM, cifra e links de YouTube, YouTube Music e Spotify.",
          "Marca uma cifra como verificada e define o tom original e o BPM opcional entre 20 e 400.",
          "Associa tags às músicas para filtrar o repertório e melhorar a pesquisa.",
          "Importa músicas ou playlists por link do YouTube e Spotify, por CSV ou lista manual, com pré-visualização e verificação por item.",
          "Exporta o repertório em CSV e imprime a lista para ensaio.",
          "Partilha músicas publicamente com uma página de leitura, sem dados privados.",
          "Vê a última vez que cada música foi cantada em eventos finalizados.",
        ],
      },
      {
        id: "ensaios",
        title: "Ensaios",
        description:
          "Ensaios fixos semanais e ensaios extraordinários, disponíveis no contexto de Louvor.",
        href: "/ensaios",
        icon: CalendarClock,
        audience:
          "Admin, admin master e líder; ministros criam extraordinários",
        items: [
          "Cria, edita e cancela ensaios fixos semanais com dia da semana e hora. Apenas líderes, administradores e admin master o podem fazer.",
          "Cria ensaios extraordinários com data e hora. Ministros, líderes, administradores e admin master podem criá-los.",
          "Um ensaio extraordinário pode substituir temporariamente um ensaio fixo. O ensaio fixo fica assinalado até à data do extraordinário.",
          "Escolhe os membros a notificar num ensaio extraordinário. Sem seleção, todos os membros da organização são notificados.",
          "Os lembretes dos ensaios fixos vão apenas para membros escalados em eventos desse dia.",
        ],
      },
      {
        id: "agenda",
        title: "Agenda e histórico",
        description:
          "Vista mensal de eventos e escalas e snapshots dos eventos já realizados.",
        href: "/agenda",
        icon: CalendarDays,
        audience: "Todos os membros",
        items: [
          "A Agenda mostra o mês com destaque no dia atual, pontos para eventos futuros e eventos passados separados dos próximos.",
          "O Histórico guarda o snapshot do setlist e da equipa de cada evento finalizado. Alterações posteriores no repertório não alteram o que já aconteceu.",
          "Cada item do histórico abre uma vista de leitura com equipa, atribuições e setlist, semelhante ao link público.",
        ],
      },
      {
        id: "notificacoes",
        title: "Notificações e dispositivos",
        description:
          "Ativação de notificações push e instalação da aplicação em cada dispositivo.",
        href: "/notificacoes",
        icon: Bell,
        audience: "Todos os membros",
        items: [
          "Cada membro ativa ou desativa notificações neste dispositivo e pode remover dispositivos antigos.",
          "No iPhone, as notificações só estão disponíveis com a app instalada no ecrã inicial em iOS 16.4 ou superior.",
          "As notificações são automáticas: alterações de eventos, lembretes de ensaios e escalas, indisponibilidade e substituições.",
          "O guia de instalação do PWA explica como adicionar a aplicação ao ecrã inicial no Safari do iPhone/iPad e no Chrome do Android.",
        ],
      },
      {
        id: "home",
        title: "Página inicial e comunidade",
        description:
          "Aviso, dízimos e ofertas, sugestões de louvores e presença online.",
        href: "/",
        icon: Home,
        audience: "Admin, admin master e líder",
        items: [
          "Líderes, administradores e admin master podem publicar um aviso visível na página inicial da organização.",
          "O admin define as opções de dízimos e ofertas em Configurações. As opções incompletas não aparecem.",
          "No contexto de Louvor, qualquer membro pode sugerir louvores. Líderes, administradores e admin master podem adicionar uma sugestão ao repertório, apagar sugestões ou apagar todas.",
          "Ao guardar uma música criada a partir de uma sugestão, a sugestão de origem é removida automaticamente.",
          "A presença online mostra a contagem para todos; os nomes ficam visíveis apenas para líderes, administradores e admin master.",
          "Cada membro gere o próprio perfil, avatar, descrição curta e tema em /perfil.",
        ],
      },
    ],
  },
  {
    title: "Supervisão",
    description:
      "Indicadores, registo de ações e ferramentas exclusivas do admin master.",
    sections: [
      {
        id: "estatisticas",
        title: "Estatísticas",
        description:
          "Resumo da organização e do repertório mais utilizado, apenas para consulta.",
        href: "/admin/estatisticas",
        icon: BarChart3,
        audience: "Admin e admin master",
        items: [
          "Consulta totais de membros, músicas, eventos e setlist, com distribuição por papel e estado dos eventos.",
          "Vê quais as músicas e artistas mais usados nos eventos da organização.",
          "Os dados são agregados e servidos em cache curta para não sobrecarregar a base de dados.",
        ],
      },
      {
        id: "auditoria",
        title: "Registo de auditoria",
        description:
          "Histórico de ações administrativas e de utilizadores sobre dados sensíveis.",
        href: "/admin/auditoria",
        icon: ShieldCheck,
        audience: "Admin e admin master",
        items: [
          "Filtra por ação, entidade e intervalo de datas. Cada registo indica quem fez, quando e sobre que entidade.",
          "As ações sensíveis ficam registadas sem tokens, palavras-passe, chaves, corpos de email ou dados de push.",
          "O tempo de retenção é configurado no ambiente. Por omissão, os registos são apagados após 365 dias.",
          "A auditoria ajuda a perceber alterações a eventos, membros, convites, repertório, organizações e configurações.",
        ],
      },
      {
        id: "admin-master",
        title: "Admin master",
        description:
          "Painel global exclusivo para quem gere todas as organizações principais.",
        href: "/admin/master",
        icon: Crown,
        audience: "Apenas admin master",
        items: [
          "Consulta o resumo de todas as organizações principais, suborganizações, membros e administradores master.",
          "Cria novas organizações principais com nome e tipo, e abre diretamente as configurações ou o contexto de cada organização.",
          "Pesquisa organizações, alterna rapidamente de contexto e gere os módulos visíveis de cada organização.",
          "Controla a opção Aparecer como membro por organização principal: ocultar remove apenas a associação como membro, mantendo o acesso global e as associações às suborganizações.",
          "Todos os acessos de administrador continuam disponíveis em cada organização.",
        ],
      },
    ],
  },
];

const ROLE_PERMISSIONS: {
  role: OrganizationRole;
  label: string;
  summary: string;
}[] = [
  {
    role: "master",
    label: "Admin master",
    summary:
      "Acesso global a todas as organizações, criação e remoção de organizações principais, gestão de admins master e todas as funções de administrador.",
  },
  {
    role: "admin",
    label: "Administrador",
    summary:
      "Configurações, identidade, membros, suborganizações, papéis exceto master, convites incluindo administradores, estatísticas, auditoria, eventos, repertório e ensaios fixos.",
  },
  {
    role: "leader",
    label: "Líder",
    summary:
      "Eventos, repertório, aprovação de setlists, convites exceto administradores, sugestões de louvores e ensaios fixos e extraordinários no contexto de Louvor.",
  },
  {
    role: "minister",
    label: "Ministro",
    summary:
      "Consulta eventos publicados, propõe alterações ao setlist que ficam pendentes de aprovação, marca indisponibilidade e cria ensaios extraordinários no contexto de Louvor.",
  },
  {
    role: "member",
    label: "Membro",
    summary:
      "Consulta eventos publicados, agenda, histórico e repertório, gere o próprio perfil e avatar, marca indisponibilidade e sugere louvores no contexto de Louvor.",
  },
];

function HelpSectionCard({ section }: { section: HelpSection }) {
  const Icon = section.icon;
  return (
    <section
      id={section.id}
      aria-label={section.title}
      className="surface scroll-mt-24 space-y-4 p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className="mt-0.5 inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground"
            aria-hidden="true"
          >
            <Icon className="size-4.5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold tracking-[-0.02em]">
                {section.title}
              </h2>
              <span className="chip bg-secondary text-[10px]">
                {section.audience}
              </span>
            </div>
            <p className="mt-1 max-w-prose text-xs leading-relaxed text-muted-foreground">
              {section.description}
            </p>
          </div>
        </div>
        <Link
          href={section.href}
          prefetch
          className="btn btn-secondary btn-sm shrink-0"
        >
          Abrir
          <ChevronRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>
      <ul className="space-y-2.5 border-t border-border pt-4">
        {section.items.map((item) => (
          <li
            key={item}
            className="flex items-start gap-2.5 text-xs leading-relaxed text-muted-foreground"
          >
            <span
              className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary"
              aria-hidden="true"
            />
            <span className="min-w-0">{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function AdminHelpGuide({ role }: { role: OrganizationRole }) {
  const roleLabel = ORGANIZATION_ROLE_LABELS[role] ?? role;
  const roleSummary = ROLE_SUMMARIES[role] ?? ROLE_SUMMARIES.member;

  return (
    <div className="space-y-8">
      <section className="surface space-y-3 p-5 sm:p-6">
        <p className="meta-label flex items-center gap-1.5">
          <CircleHelp className="size-3.5 text-primary" aria-hidden="true" />O
          teu papel
        </p>
        <h2 className="text-xl font-semibold tracking-[-0.02em]">
          {roleLabel}
        </h2>
        <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
          {roleSummary}
        </p>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Este guia explica cada área que podes gerir. Páginas fora do teu papel
          ficam ocultas na navegação ou bloqueadas no servidor.
        </p>
      </section>

      <nav aria-label="Secções do guia" className="flex flex-wrap gap-2">
        {GROUPS.flatMap((group) => group.sections).map((section) => (
          <a
            key={section.id}
            href={`#${section.id}`}
            className="inline-flex min-h-11 items-center rounded-full border border-border bg-card px-3.5 text-xs font-medium text-foreground transition-colors hover:bg-secondary"
          >
            {section.title}
          </a>
        ))}
      </nav>

      {GROUPS.map((group) => (
        <section
          key={group.title}
          aria-label={group.title}
          className="space-y-4"
        >
          <div className="space-y-1">
            <h2 className="text-lg font-semibold tracking-[-0.02em]">
              {group.title}
            </h2>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {group.description}
            </p>
          </div>
          <div className="space-y-4">
            {group.sections.map((section) => (
              <HelpSectionCard key={section.id} section={section} />
            ))}
          </div>
        </section>
      ))}

      <section aria-label="Permissões por papel" className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold tracking-[-0.02em]">
            Permissões por papel
          </h2>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Resumo do que cada papel pode fazer. As permissões são sempre
            verificadas no servidor em cada ação.
          </p>
        </div>
        <div className="surface divide-y divide-border overflow-hidden">
          {ROLE_PERMISSIONS.map((item) => (
            <div
              key={item.role}
              className="flex flex-col gap-1.5 px-4 py-4 sm:flex-row sm:gap-4 sm:px-5"
            >
              <p className="flex shrink-0 items-center gap-1.5 text-sm font-semibold sm:w-36">
                {item.role === "master" ? (
                  <Crown className="size-3.5 text-primary" aria-hidden="true" />
                ) : null}
                {item.label}
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {item.summary}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="surface flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
        <div className="min-w-0">
          <p className="section-title flex items-center gap-2">
            <Tags className="size-4 text-primary" aria-hidden="true" />
            Precisa de rever a configuração inicial?
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            A configuração inicial do admin vive em Configurações e pode ser
            reaberta ou concluída manualmente.
          </p>
        </div>
        <Link
          href="/admin/configuracoes"
          prefetch
          className="btn btn-primary btn-sm shrink-0"
        >
          Abrir configurações
          <ChevronRight className="size-3.5" aria-hidden="true" />
        </Link>
      </section>

      <section className="surface space-y-2 p-4 sm:p-5">
        <h2 className="text-sm font-semibold">Atalhos rápidos</h2>
        <div className="flex flex-wrap gap-2">
          {[
            { href: "/admin/membros", label: "Membros" },
            { href: "/admin/convites", label: "Convites" },
            { href: "/admin/organizacoes", label: "Organizações" },
            { href: "/admin/estatisticas", label: "Estatísticas" },
            { href: "/admin/auditoria", label: "Auditoria" },
            { href: "/admin/configuracoes", label: "Configurações" },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              prefetch
              className="inline-flex min-h-11 items-center gap-1 rounded-full border border-border bg-background px-3.5 text-xs font-medium text-foreground transition-colors hover:bg-secondary"
            >
              {item.label}
              <ChevronRight className="size-3.5" aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
