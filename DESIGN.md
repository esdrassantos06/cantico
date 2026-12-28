# DESIGN.md · Minimalismo Editorial (Cântico)

## Mundo Visual Escolhido

- **Direção**: `Minimalismo Editorial` (Architectural rehearsal sheets & Swiss modernist typography)
- **Modo**: `Operate` (leitura rápida em smartphone durante preparação, ensaio e culto).

## Paleta

- **Claro (Alabastro)**:
  - Fundo (`--background`): `#fcfcfa`
  - Superfície (`--card`): `#ffffff`
  - Superfície sutil (`--secondary` / `--muted`): `#f2f2ef`
  - Tinta principal (`--foreground`): `#18181b`
  - Tinta secundária (`--muted-foreground`): `#5c5c66`
  - Linhas divisórias (`--border`): `#e4e4e7`
  - Acento primário (`--primary`): `#0f766e` (teal editorial)
  - Acento suave (`--accent` / `--accent-foreground`): `#e6f7f3` / `#0b5f57`
- **Escuro (Grafite de Palco)**:
  - Fundo (`--background`): `#111214`
  - Superfície (`--card`): `#16181b`
  - Superfície sutil (`--secondary` / `--muted`): `#1a1c20`
  - Tinta principal (`--foreground`): `#f4f4f0`
  - Tinta secundária (`--muted-foreground`): `#a1a1aa`
  - Linhas divisórias (`--border`): `#27272a`
  - Acento primário (`--primary`): `#2dd4bf`
  - Acento suave (`--accent` / `--accent-foreground`): `#132a27` / `#5eead4`
- **Estados**: `--destructive`, `--warning`, `--success`, `--info` com variantes claras/escuras para contraste AA.

## Tipografia e Ritmo

- **Interface e Títulos**: `Plus Jakarta Sans` (`--font-sans`), títulos principais com `tracking-[-0.03em]`.
- **Tons, Horários e Posições**: `JetBrains Mono` (`--font-mono`) com `tabular-nums`.
- **Hierarquia sem caixas pesadas**: Evitar cartões aninhados e bordas redundantes; estruturar listas e blocos com divisores `1px` (`divide-y`) e respiro generoso.
- **Títulos de secção e metadados**: `.section-title` (título curto de secção) e `.meta-label` (rótulo monoespaçado em maiúsculas pequenas).
- **Alvos táteis**: Mínimo `44px` (`min-h-11`) em links, botões, tabs e itens de navegação móvel.

## Componentes e Padrões

- **PageHeader**: cabeçalho consistente com `back`, `badge`, `title`, `meta`, `description` e `actions`; usado em todas as páginas autenticadas e públicas.
- **AuthShell / PublicShell**: login/convite com painel editorial em desktop e marca no topo; páginas públicas com `Logo`, selo "Somente leitura" e conteúdo centrado.
- **Superfícies (`.surface`)**: `rounded-2xl border border-border/80 bg-card` com sombra subtil (`--shadow-color`) e padding gerado por página; listas internas usam `divide-y`.
- **Botões (`.btn`)**: pill com `min-h-11`; variantes `btn-primary` (tinta), `btn-brand` (teal), `btn-secondary`, `btn-outline`, `btn-danger`, `btn-sm` e `btn-icon` (`size-11`).
- **Formulários**: `fieldClassName` global (`h-11`, `user-invalid:` e `aria-invalid:`); `FormField`/`FieldLabelRow` colocam o erro inline à direita do label (`role="alert"`), sem espaço reservado nem deslocamento; `FormMessage` é caixa tingida de erro ou sucesso. Selects recebem seta e padding via CSS global. Em contentores `flex-col` no mobile, o crescimento horizontal usa `sm:flex-1` para não anular o `h-11` no eixo vertical.
- **Tema**: o `ThemeToggle` usa ícones Lua/Sol alternados por CSS (`dark:hidden` / `hidden dark:inline-block`) e `aria-label="Alternar tema"` fixo, evitando divergência de hidratação com o tema resolvido pelo `next-themes`.
- **Tabs**: `SegmentedTabs` (`src/components/ui/segmented-tabs.tsx`) em `rounded-xl bg-secondary p-1`, botões com `min-h-11`, item ativo `bg-background shadow-sm`, `aria-controls` para o `tabpanel`, roving tabindex e navegação por setas/Home/End. Acessibilidade global: `lang="pt-BR"`, contraste AA também em warning/success/placeholders, foco visível, `aria-live` em pesquisas e reordenação, e `prefers-reduced-motion` respeitado.
- **Navegação móvel**: itens da barra inferior e botão de conta com fundo ativo único `bg-accent` em `h-12 w-[calc(100%-0.5rem)] rounded-xl px-1 py-1.5`, ícone e label agrupados; label do utilizador com `truncate`.
- **Menu de conta móvel**: bottom sheet via portal com backdrop, `rounded-2xl`, respeita `safe-area-inset-bottom`, bloqueia scroll do body, foco inicial no primeiro item, setas/Home/End e `Escape` devolve foco ao botão.
- **Papéis e escalação**: `MinisterBadge` usa `bg-primary text-primary-foreground` para o título de Ministro; `EscaladoBadge` usa borda `2px` em `primary` (`border-2 border-primary`), texto `primary` e fundo do cartão, com `Escalado · <atribuição>` (truncado em `max-w-48`). Aparece na próxima escala, nos próximos eventos, na Agenda e em Eventos quando o utilizador tem atribuição no evento, ao lado do badge de Ministro quando aplicável.
- **Repertório e setlist**: tom e BPM apresentados em badges gémeos (`SongBpmBadge`) em todas as listas de músicas (repertório, evento, histórico, home, perfil e links públicos); em linhas editáveis do setlist o BPM fica na linha de metadados para não comprimir o título; pesquisa de músicas do evento usa badge `N versões` apenas quando há mais de uma versão.
- **Histórico por mês**: secções com título do mês em `capitalize`, contagem monoespaçada à direita e cartões de evento com `space-y-4` entre si, mantendo os divisores `1px` e o ritmo editorial. O cartão inteiro abre `/historico/[id]` (vista de leitura com `EventSchedule`, igual ao link público), com link no título, rodapé "Ver detalhes" e foco visível no contorno do cartão.
- **Calendário da Agenda**: grelha sem caixas por dia, cabeçalho com divisor `1px`, dia atual com círculo `bg-primary` e `aria-current="date"`, dias com eventos futuros em `bg-accent` com até 3 pontos teal e `+N`; dias passados com eventos usam `bg-secondary/60` e pontos `bg-muted-foreground/50`; nomes dos eventos no `title`. Na lista, eventos passados aparecem depois dos próximos, com fundo `bg-secondary/30` e chip "Passado"; quando o mês já passou ou não tem eventos futuros, a secção "Próximas escalas" (admin: "Próximos eventos") mostra os eventos a partir do dia atual com atalho "Mês atual".
- **Eventos**: lista com o mesmo tratamento de passados (`EventListRow`): eventos finalizados com data anterior abrem `/historico/[id]` e mostram chip "Passado"; rascunhos e eventos de hoje/futuros abrem `/eventos/[id]`.
- **Estados de erro e 404**: `StatusScreen` compartilhado com cabeçalho de marca e `ThemeToggle`; 404 usa código `404` grande em monoespaçado teal, erros usam ícone `TriangleAlert` em círculo `bg-destructive/10`, título `tracking-[-0.03em]`, descrição com recuperação e ações em `.btn`; referência técnica do erro em monoespaçado quando existe.
- **Tour de instalação PWA**: bottom sheet mobile via portal (`src/components/pwa/install-tour-dialog.tsx`) com backdrop, safe-area, foco inicial, armadilha de Tab, `Escape` para fechar e scroll do body bloqueado. Cada passo combina ilustração vetorial geométrica animada (`install-step-art.tsx`, pulso de toque + linha/realce em `primary`, reduzida com `prefers-reduced-motion`), título curto e ação única (`Continuar`/`Voltar`/`Concluir`). Progresso em segmentos `h-1` e contador monoespaçado. Só abre no celular fora do modo standalone; desktop mantém o fluxo normal.
- **Home da organização**: a home raiz é um hub de contexto para todos os papéis, com o nome da organização e chip `Organização principal`, a instrução para escolher o ministério, a nota de que ensaios e sugestões ficam nas suborganizações definidas como Louvor, a lista de suborganizações com ícone escolhido entre presets e ação `Abrir contexto`, os atalhos da organização e o grupo `Organização` com aviso, dízimos e ofertas e presença online. Administradores e admin master veem a mesma hierarquia, sem blocos operacionais duplicados no contexto raiz.
- **Sugestões de louvores**: disponível apenas no contexto do ministério de Louvor, com formulário no topo e lista em linhas com divisores `1px`, scroll interno quando há muitas sugestões, contagem total e estado vazio explícito. Líderes/admins têm `Adicionar ao repertório` e `Apagar todas`; qualquer autor pode apagar a própria sugestão e líderes/admins podem apagar qualquer uma, sempre com confirmação e nomes de ação específicos. Ao guardar a música, a sugestão de origem é removida. Links YouTube, YouTube Music e Spotify pré-preenchem o formulário de nova música.
- **Admin master**: resumo em chips no cabeçalho, lista de organizações com pesquisa condicional, suborganizações e módulos visíveis, interruptor `Aparecer como membro` por organização, contexto atual marcado e ações `Configurações`/`Abrir contexto`; administradores globais com chip `Você`; criação de organização no fim do painel.
- **Skeletons**: `skeleton-shimmer` com `aria-label` em português ("Carregando ...") e `aria-busy="true"`, mantendo a geometria final.
- **Overdrive (Fluxo vivo)**: entrada em spring na home principal, home de suborganização e perfil; ações rápidas em pills horizontalmente roláveis; pulso na presença online; View Transitions na mudança de tema e transição partilhada `home-stage` entre organização e próxima escala; perfil com navegação por secções, guardar nome otimista e feedback `Guardado`. Respeita `prefers-reduced-motion` com fallback estático.
- **Avatares de músico**: ilustração SVG em camadas (fundo circular, cabelo, roupa, calçado, rosto, chapéu, acessórios e instrumento) em `src/components/avatar/musician-avatar.tsx`, com configuração validada em `src/lib/avatar/config.ts`. O editor em `/perfil/avatar` usa uma área `max-w-5xl` no desktop, com uma linha de etapas conectada (nós preenchidos a primary com check apenas quando o utilizador escolhe uma opção nessa etapa, ligados por segmentos que avançam com animação; etapas por escolher ficam vazias), pré-visualização grande e fixa na coluna esquerda e uma grelha adaptativa de cartões (`repeat(auto-fill, minmax(94px, 1fr))`) com mini avatares isolados da camada em edição. No telemóvel, a linha de etapas é rolável na horizontal e centra a etapa ativa, a pré-visualização inline é compacta e aparece ampliada no canto inferior direito quando sai do ecrã. As alterações não guardadas ficam em `localStorage` por utilizador e são restauradas ao recarregar, com aviso e ação `Descartar rascunho`; o rascunho é limpo ao guardar, descartar ou terminar sessão. Cores usam amostras circulares com check dentro da amostra. O editor inclui também a etapa `Rosto` com barba e bigode (por fazer, cheia, feita, bigode, bigodão, cavanhaque e combinações) e maquilhagem (natural, batom, delineado e combinações). O diretório `/membros` usa linhas com avatar, nome, papel, descrição curta e instrumentos, sem email.
- **Overdrive dos avatares (`Palco vivo`)**: a pré-visualização usa `AnimatePresence` e spring para cruzamentos de camadas, brilho radial que segue a cor do instrumento, pulse SVG do instrumento (`.avatar-instrument-play`), passos com entrada curta em `x`, `Surpreender-me` com shuffle escalonado e morph FLIP do editor para o avatar do perfil ao guardar. Tudo reduzido ou desativado com `prefers-reduced-motion`.
- **Identidade e logos invertidas**: em `/admin/configuracoes`, a organização tem uma logo pequena para o computador e uma logo grande para o telemóvel, cada uma no seu cartão com upload, remoção, pré-visualização em cartões claro e escuro fixos e quatro escolhas de inversão (nunca, só no tema escuro, só no tema claro, em ambos) com atualização imediata e check no controle ativo. A navegação e as páginas públicas aplicam `invert`/`dark:invert` à imagem e escolhem a logo conforme o ecrã. O favicon fica num cartão próprio, usado apenas no separador e metadados, e existe um interruptor `Ocultar nome no cabeçalho` para deixar apenas a logo.
- **Criação de organização**: em `/admin/organizacoes`, `/admin/membros` e `/admin/master`, o formulário de nova organização principal fica num `<dialog>` modal aberto pelo botão `Nova organização`, com foco no nome, fecho por `Escape`, backdrop ou `Cancelar` e scroll do body bloqueado.
- **Home e perfil**: o cartão de avatar da homepage mostra avatar, nome e descrição curta (até 100 caracteres), sem resumo de roupa; apenas o grupo do personagem balança suavemente em repouso e faz pulse do instrumento ao passar o rato ou tocar, mantendo o fundo circular, os brilhos e a sombra parados. A descrição edita-se em `/perfil`, no bloco de dados pessoais, com contador de caracteres.
- **Movimento**: animações sutis (`page-enter`, shimmer) desativadas ou reduzidas em `prefers-reduced-motion`; `scroll-smooth` desligado nesse modo.

## Marca

- **Símbolo**: arco "C" aberto com três barras verticais de louvor; wordmark "Cântico" em Plus Jakarta Sans.
- **Ficheiros**: `public/brand/logo-primary-{light,dark}.svg`, `logo-icon-{light,dark}.svg`, `logo-mono-{light,dark}.svg`, `logo-mono-mark.svg`, `icon-tile.svg`, `icon-maskable.svg`.
- **Uso**: componente `Logo`/`LogoMark` (`tone`: `brand`, `mono`, `inverse`), ícone de app em `src/app/icon.svg`, ícones PWA em `public/icons/` e favicon/manifest alinhados.
- **Emails**: templates HTML em `src/lib/email/templates.ts` com marca Cântico, suporte a tema claro/escuro, CTA e fallback textual; dados do utilizador sempre escapados.
