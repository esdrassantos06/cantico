# Estado do Projeto

- **Versão atual**: 1.58.1
- **Fase atual**: Blocos A-M concluídos (presença online adicionada)
- **Última fase concluída**: Fase 8: Funcionalidades Avançadas
- **Workspace**: `/Volumes/Z Code/programming/louvor-app`

## Funcionalidades Concluídas

- Avatares de músico em SVG com editor por passos em `/perfil/avatar`, guardados em `user_avatar`; visíveis no menu, na homepage, no perfil e no diretório `/membros`, que mostra avatares, papéis, instrumentos e perfis de membros do mesmo ministério sem email.
- Home da organização principal como hub de suborganizações para admins e admin master; ensaios e sugestões de louvores apenas no contexto da suborganização de Louvor, incluindo navegação, rota e validação no servidor.
- Overdrive `Palco vivo` no editor de avatar, descrição curta de perfil até 100 caracteres, duas logos (pequena no computador e grande no telemóvel) com inversão independente por tema, favicon separado e opção de ocultar o nome no cabeçalho em `/admin/configuracoes`, metadados autenticados com a marca da organização e criação de organizações em diálogo modal.
- Tipo de ministério explícito (`worship`, `diaconate`, `kids`, `other`) e ícone selecionável por suborganização, configuráveis na administração; o contexto de Louvor deixa de depender do nome.
- Menu de conta móvel com toggle estável, aba de conta do mesmo tamanho das restantes e painel limitado pelas áreas seguras do iPhone.
- Estabilidade móvel sem scroll horizontal: campos nativos de data e hora limitados ao contentor no iPhone, inputs e selects com largura máxima do contentor, grelhas flexíveis com `min-width: 0` e skeletons de carregamento nas páginas que ainda mostravam texto ou nada enquanto carregavam.
- Avatar com animação de palco em todos os locais onde aparece, incluindo página inicial, perfil próprio, perfil de membro, diretório, menu da conta, administração de membros, convites e editor de avatar, com balanço em repouso e pulse do instrumento ao passar o rato ou tocar.
- Primeiros passos na página inicial enquanto não forem ignorados, com conjuntos distintos por papel (admin master, administrador, líder, ministro e membro) e módulos ativos, mostrados depois do tour de instalação PWA no telemóvel e com o estado de `Ignorar` guardado em `localStorage` e limpo no logout.
- Reuniões com escolha exclusiva entre Reunião Extraordinária e Reunião Mensal, com Ensaio Técnico opcional, e sumário da reunião em blocos editoriais (Título, Subtítulo, Parágrafo, Citação e Lista) com notificação a todos os membros quando é escrito ou alterado.
- Guia de administração em `/admin/ajuda` para administradores, admin masters e líderes, com explicação de todas as áreas geridas, ligações diretas e resumo de permissões por papel.
- Menu e painel `/admin/master` exclusivos do admin master, com resumo global, pesquisa de organizações, totais de membros com suborganizações, ligação direta às configurações, troca de contexto e identificação do admin atual; página `/admin/membros` com seletor customizado de organização, filtros por suborganização e tags visíveis.
- Página inicial com presença online (`user_presence`, heartbeat a cada 45 s), sugestões de louvores com adição pré-preenchida ao repertório, apagar individual/apagar todas e gestão de dízimos/ofertas obrigatoriamente completos.
- Temas completos para claro e escuro (Verde-água, Azul, Violeta, Rosa, Âmbar, Ardósia e OLED/Off-white), guardados localmente e aplicados a toda a aplicação antes do primeiro render.
- Bloco D: tags de músicas com filtro e pesquisa, última vez cantada, preview inline de YouTube/Spotify, configuração inicial e definições por organização em `/admin/configuracoes`, exportação/importação CSV com rate limit, rota imprimível do repertório e estatísticas administrativas em cache curto.
- Bloco C: service worker versionado com precache, cache-first/network-first, IndexedDB por utilizador, snapshots de eventos e repertório, ecrãs offline, modo de leitura sem mutações, limpeza no logout e botão de limpeza manual.
- Bloco G: organizações principais e suborganizações, papéis admin/leader/minister/member, organização ativa com switcher no menu, isolamento por `organization_id`, gestão de membros por organização, convites multi-organização e E2E com base temporária.
- Bloco B: QR code local e link copiável apenas na criação, impressão da página pública e do evento, endpoint ICS RFC 5545 com `Europe/Lisbon`, estado `cancelled`, notificações `event_updated`/`event_cancelled`/`member_unavailable`/`member_available`, agrupamento de alterações e validação no worker.
- Bloco A: rate limit partilhado em Redis com TLS estrito, Lua atómico, fallback em memória e integração no Better Auth; CSP estática e HSTS; tokens de partilha guardados apenas como hash em duas fases de migração; `audit_log` com página `/admin/auditoria`; retenção de notificações e auditoria no worker; `/privacidade`, exportação pessoal em JSON e anonimização administrativa; CI com audit, cobertura, drift Drizzle, Playwright e axe.
- Checkbox "Cifra verificada" nos formulários de criação de música e na pré-visualização de importação de músicas/playlists, aplicada individualmente a cada música importada.
- Toasts do shadcn (Sonner) para feedback de ações em todo o app, incluindo administração de ministérios, eventos, repertório, aceitação de convite e perfil, com `Toaster` no layout raiz.
- Banner de lembretes da home com texto próprio para computador (ativar notificações no navegador) e telemóvel (instalar app).
- Troca de rotas sem animações de entrada bloqueantes e com prefetch em todos os links internos, apoiada no cache privado e no Partial Prefetching.
- App instalada no telemóvel restaura a última aba principal ativa ao abrir e sincroniza a navegação ativa ao retomar a página.
- Recuperação de palavra-passe iniciada apenas por administradores em `/admin/membros`, com página pública `/redefinir`, token de 1 hora, cooldown de envio, revogação de sessões e endpoint público de pedido desativado.
- Fase 1: fundação Next.js 16, Tailwind, shadcn/ui, Impeccable, ambiente, Drizzle + PostgreSQL, cache, PWA base, health check, worker, CI e Vitest.
- Fase 2: Better Auth, papéis `admin`/`user`, convites via Brevo, login email/palavra-passe e Google, proteção de rotas e `/admin/convites`.
- Fase 3: repertório Oficial e Externas com versões por link, busca MiniSearch, CRUD administrativo, cache por tags e tom preferido.
- Fase 4: eventos, duplicação sem data, equipa e permissões contextuais, setlist com limites, drag tátil, snapshots, histórico e perfil real.
- Fase 5: PWA push, inscrições por dispositivo, tutorial Android/iPhone/Desktop, agendamentos persistentes e worker independente.
- Fase 6: links públicos de eventos finalizados com tokens seguros/revogáveis e páginas públicas de músicas.
- Fase 7: 43 testes unitários, verificação de segredos no CI, cabeçalhos de segurança, auditoria de dependências e documentação de deploy/backups/monitorização.
- Fase 8: membros/ministérios, agenda mensal, substituições, importação em lote de músicas únicas ou playlists do YouTube/Spotify com verificação, tom original e cifras CifraClub.
- Homepage ligada a dados reais (próxima escala, setlist e próximos eventos) e selects com estilo global espaçado.
- UI: tema claro/escuro/automático com `next-themes` e esquemas completos de cores para cada modo, tom obrigatório no setlist e melhorias de seleção/drag em mobile.
- Revisão visual Impeccable em todas as páginas (mobile-first e desktop): PageHeader, superfícies, tabs >=44px, erros inline junto ao label sem layout shift, skeletons com shimmer, foco visível e `prefers-reduced-motion`.
- Identidade visual: logo SVG (`Logo`/`LogoMark` e variantes em `public/brand/`), favicon, ícones PWA (normal, maskable, apple-touch e badge) e selo de marca nas páginas de autenticação e públicas.
- Emails transacionais customizados (convite e redefinição de palavra-passe) com layout de marca, tema claro/escuro, CTA, fallback textual e escape de HTML.
- Cache privado por sessão nas ecrãs internas (`use cache: private`) com prefetch das rotas dinâmicas, navegação sem skeleton repetido e invalidação alargada após mutações.
- Estado de permissão de notificações reativo em `/notificacoes`, atualizado após autorização e por eventos do navegador (Permissions API, foco e visibilidade). Quando a permissão é revogada no dispositivo, a inscrição push é removida do navegador e revogada no servidor.
- Metadados Next.js consistentes em todas as páginas (título, descrição, Open Graph e Twitter), com `generateMetadata` nas páginas públicas dinâmicas.
- Overdrive (Fluxo vivo): home principal com lançador de suborganizações animado, ações rápidas por módulos, presença com pulso e View Transitions; home de suborganizações com palco principal partilhado e entrada em spring; perfil com navegação por secções, guardar nome otimista, tags táteis e mudança de tema com View Transitions.
- Polimento mobile: campos com fonte mínima de `16px` para evitar zoom no iOS, navegação inferior com um único fundo ativo por item e menu de conta em bottom sheet acessível.
- Calendário da Agenda sem caixas por dia, com destaque do dia atual, pontos de eventos e `+N` para dias com mais de três eventos.
- `ThemeToggle` sem divergência de hidratação: ícones alternados apenas por CSS e label estável; campo de novo ministério mantém `h-11` no mobile com `sm:flex-1`.
- BPM opcional nas músicas do repertório, capturado como snapshot no setlist e apresentado no repertório, evento, histórico, home e páginas públicas.
- Pesquisa de músicas do evento assinala com badge as músicas que têm mais de uma versão.
- Escalas publicadas visíveis para todos os utilizadores (Agenda, Home e Eventos) com destaque da atribuição pessoal; rascunhos restritos a administradores.
- Estados de erro de rota, erro global e 404 com identidade visual consistente, recuperação e referência de erro.
- `pnpm build` aplica as migrations Drizzle antes do `next build`, incluindo o deploy de produção na Vercel, com a configuração SSL da aplicação.
- Histórico de eventos separado por mês com cabeçalhos mensais e contagem de eventos.
- Revisão de acessibilidade e performance em todo o app: tabs acessíveis por teclado, labels específicos, erros associados aos campos, regiões dinâmicas, calendário legível por leitores de ecrã, contraste AA ajustado, `lang="pt-BR"`, pesquisa MiniSearch diferida e carregamento diferido de blocos pesados do evento.
- Histórico de eventos separado por mês com cabeçalhos mensais e contagem de eventos; cada snapshot abre o detalhe em `/historico/[id]` no mesmo formato de leitura do link público.
- Agenda com dias e eventos passados visualmente distintos, próximos eventos primeiro e secção "Próximas escalas" quando o mês já passou ou não tem eventos futuros.
- Tour de instalação do PWA na ecrã inicial do telemóvel (fora do modo instalado): bottom sheet em passos com ilustrações animadas, orientado ao Safari no iPhone/iPad e ao Chrome no Android, com passo para abrir no navegador correto quando o utilizador está noutro navegador. Desktop inalterado; `/notificacoes` reutiliza o mesmo guia.

## Plano de Evolução

O plano completo dos blocos C a M, incluindo multitenancy, ensaios, reuniões, convidados, temas por utilizador e melhorias da home, está registado em `docs/EVOLUTION-PLAN.md`.

- Aprovação de setlist: alterações de ministros ficam em `event_setlist_review` e só são aplicadas com aceitação de líder/admin/master; rejeição repõe o snapshot aprovado.
- Líderes também gerem convites por email e link, incluindo aprovação e rejeição de pedidos pendentes; convites para administradores ficam restritos a admins/master.

## Funcionalidades em Desenvolvimento

- Fase 7 concluída em código/automação; faltam verificações manuais em dispositivos reais, deploy, backups automáticos e alertas operacionais.

## Pendências Conhecidas

- Verificações manuais: Android/iPhone reais, Web Push em segundo plano, deploy Vercel/Coolify e teste de restauro de backup.
- Verificações manuais da Fase 7: dispositivos reais, deploy, backups/restauro e alertas.
- OAuth de utilizador para playlists privadas e verificação automática de cifras CifraClub.

## Últimas Migrations

- `drizzle/0000_demonic_baron_strucker.sql` (`installation_setting`)
- `drizzle/0001_soft_lifeguard.sql` (autenticação e `invitation`)
- `drizzle/0002_flashy_shocker.sql` (`song`, `song_version`, `user_song_preference`)
- `drizzle/0003_quick_maggott.sql` (`label`/`performer` opcionais)
- `drizzle/0004_quiet_gabe_jones.sql` (`event`, `event_minister`, `event_song`, `user_instrument_tag`)
- `drizzle/0005_perfect_annihilus.sql` (`push_subscription`, `notification_job`, `notification_log`)
- `drizzle/0006_magical_james_howlett.sql` (`event_share`)
- `drizzle/0007_wise_runaways.sql` (`song.original_key`, `song.chords_url`, `song.chords_verified`, `ministry`, `user_ministry`)
- `drizzle/0008_round_sinister_six.sql` (`song.bpm`, `event_song.bpm`)
- `drizzle/0009_share_token_hash.sql` (`event_share.token_hash` preenchido e único)
- `drizzle/0010_share_token_cleanup.sql` (`event_share.token` nullable e limpo)
- `drizzle/0011_audit_log_and_retention_indexes.sql` (`audit_log` e índices de retenção)
- `drizzle/0012_event_calendar_sequence.sql` (`event.calendar_sequence`)
- `drizzle/0013_organizations_multitenancy.sql` (`organization`, `organization_member`, `organization_id`, suborganizações)
- `drizzle/0014_` a `drizzle/0016_`: evoluções de organizações, convites e eventos por suborganização
- `drizzle/0017_repertoire_tags_and_indexes.sql` (`song_tag`, `song_tag_link`, índices de eventos e setlist)
- `drizzle/0018_installation_settings_per_organization.sql` (unicidade por organização em `installation_setting`)
- `drizzle/0019_member_unavailability.sql` (`member_unavailability.substituted_at` e `notification_job.subject_user_id`)
- `drizzle/0020_rehearsals.sql` (`rehearsal`, `rehearsal_participant`, `rehearsal_id` nas notificações e módulo `rehearsals`)
- `drizzle/0021_meetings_and_guests.sql` (`event.event_type`, `event.meeting_type`, `event_minister.is_guest` e `user_id` opcional)
- `drizzle/0022_version_media_links.sql` (links de mídia, tom e cifra por versão)
- `drizzle/0023_member_invite_links.sql` (`invite_link`, `pending_member`)
- `drizzle/0024_home_community.sql` (`song_suggestion`)
- `drizzle/0025_organization_brand.sql` (`organization.logo_url`, `organization.favicon_url`)
- `drizzle/0026_user_presence.sql` (`user_presence`)
- `drizzle/0027_event_setlist_review.sql` (`event_setlist_review`)
- `drizzle/0028_user_avatar.sql` (`user_avatar`)
- `drizzle/0029_organization_logo_invert.sql` (`organization.logo_invert_theme`)
- `drizzle/0033_organization_logo_large.sql` (`organization.logo_large_url`, `organization.logo_large_invert_theme`)
- `drizzle/0034_organization_hide_brand_name.sql` (`organization.hide_brand_name`)
- `drizzle/0030_user_bio.sql` (`user.bio`)
- `drizzle/0031_organization_ministry_type.sql` (`organization.ministry_type`)
- `drizzle/0032_organization_ministry_icon.sql` (`organization.ministry_icon`)
- `drizzle/0035_notifications_org_and_feedback.sql` (`notification_job.organization_id` para notificações de organização)
- `drizzle/0036_notification_inbox_read_at.sql` (`notification_job.read_at` e índice para a central de notificações)
- `drizzle/0037_orange_nitro.sql` (`song_version.original_key`, `song_version.bpm` e preenchimento das versões existentes com os valores ao nível da música)

## Últimas Decisões Arquiteturais

- Links públicos usam token aleatório guardado apenas como hash SHA-256, com revogação imediata e verificação por pedido sem cache partilhado; o token em claro só aparece na criação.
- Apenas eventos finalizados são acessíveis publicamente.
- Páginas públicas usam DTOs sanitizados sem emails nem dados privados.
- Ecrãs autenticadas usam cache privado no navegador (`use cache: private` com `cacheLife("minutes")`), nunca cache partilhado no servidor; mutações limpam a cache de cliente com `revalidatePath`/`revalidateEventViews` e dados de outras sessões refrescam na navegação após a janela de stale.
- Rate limiting partilhado em Redis com TLS estrito e script Lua atómico no proxy e no Better Auth, com fallback em memória quando o Redis falha ou excede o timeout.
- Qualidade de código: Prettier configurado globalmente, `eslint-config-prettier` para evitar conflitos, ESLint sem avisos, scripts `format`/`format:check`/`lint:fix` e verificação de formato no CI.

## Instruções para Retomar o Desenvolvimento

1. Entrar em `/Volumes/Z Code/programming/louvor-app`.
2. Confirmar que `pnpm typecheck && pnpm lint && pnpm format:check && pnpm test && pnpm build` passam.
3. Com PostgreSQL local ativo, executar `pnpm test:integration`.
4. Confirmar que as migrations estão aplicadas (`pnpm build` já as aplica no deploy; localmente `pnpm db:migrate`).
5. Executar o checklist de produção em `docs/DEPLOYMENT.md`.
6. Executar a revisão visual Impeccable em sessão própria.
