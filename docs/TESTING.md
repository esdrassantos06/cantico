# Testes

## Ferramenta

- **Vitest** (`vitest.config.ts`) para testes unitários e de contrato, com cobertura V8 e thresholds mínimos.
- **Playwright** (`playwright.config.ts`) para E2E em Chromium e **@axe-core/playwright** para acessibilidade WCAG 2.0, 2.1 e 2.2 A/AA.

## Como Executar

```bash
pnpm test
```

Para modo watch durante o desenvolvimento:

```bash
pnpm test:watch
```

## Cobertura Atual

- `src/lib/avatar/config.test.ts`: valores predefinidos, normalização, validação estrita, ordem dos sete passos do editor, cobertura de todas as opções e resumo do avatar.
- `src/components/avatar/musician-avatar.test.tsx`: avatar acessível, dimensões, variações combinadas e renderização de todas as opções de cada camada.
- `src/components/avatar/avatar-motion.test.tsx`: avatar com animação de palco e pulse do instrumento no perfil e na página inicial.
- `src/components/avatar/avatar-editor.test.tsx`: passo inicial, pré-visualização, passos visíveis e ações do editor.
- `src/lib/avatar/draft.test.ts`: rascunho local por utilizador, etapas escolhidas, rascunhos inválidos e fallback sem armazenamento.
- `src/components/members/member-directory.test.tsx`: diretório com avatar, papel e instrumentos, estado vazio, perfil sem email, avatar com animação de palco e ligação ao editor apenas para o próprio membro.
- `src/app/perfil/avatar-actions.test.ts`: validação, upsert, rate limit, auditoria e invalidação de vistas ao guardar o avatar.
- `src/app/perfil/actions.test.ts`: validação da descrição curta (limite de 100 caracteres, limpeza e invalidação das vistas).
- `src/lib/brand/logo-invert.test.ts`: normalização e classes de inversão da logo por tema.
- `src/lib/organization-metadata.test.ts`: título, Open Graph e ícones com o nome e a marca da organização ativa.
- `src/app/admin/configuracoes/identity-actions.test.ts`: atualização do tema de inversão de cada logo, visibilidade do nome no cabeçalho, auditoria e rejeição de valores inválidos.
- `src/components/admin/organization-create-dialog.test.tsx`: botão de criação e diálogo modal com o formulário.
- `src/app/admin/ajuda/page.test.tsx`: guia de administração com áreas, ligações diretas e resumos distintos para administrador, líder e admin master.
- `src/lib/organizations/ministry.test.ts`: tipo de ministério explícito para o contexto de Louvor, normalização de valores inválidos e ativação apenas em suborganizações.
- `src/lib/organizations/ministry-icons.test.ts`: ícones predefinidos por tipo de ministério, validação e fallback de chaves.
- `src/components/home/home-extras.test.tsx`: ensaios e sugestões escondidos fora do Louvor, com estados vazios e dados no contexto certo.
- `src/lib/auth/policy.test.ts`: duração de sessão (90d/30d), validade de convites, normalização de email, papéis permitidos, limites de campos e rotas públicas.
- `src/lib/email/brevo.test.ts`: contrato do envio de emails pela API do Brevo.
- `src/lib/repertoire/policy.test.ts`: bancos de músicas, tons musicais, BPM (validação, parsing e formatação), URLs http(s), criação de música/versão e preferência de tom.
- `src/lib/events/policy.test.ts`: datas/horas, schema de evento, tipos de reunião múltiplos com compatibilidade de formato antigo, BPM em música externa e limites de músicas numeradas, categorias especiais e externas.
- `src/components/events/meeting-type-field.test.tsx`: chips de seleção múltipla de tipo de reunião e erro associado ao grupo.
- `src/lib/events/calendar.test.ts`: validação de meses, navegação, grelha mensal e agrupamento/formatação de eventos por mês.
- `src/lib/events/setlist-approval.test.ts`: quem pode aprovar alterações ao setlist e mensagens de submissão pendente.
- `src/lib/events/access.test.ts`: visibilidade de eventos publicados e rascunhos por papel.
- `src/components/history/history-list.test.tsx`: separação do histórico em secções por mês e títulos de evento em `h3`.
- `src/components/home/home-quick-actions.test.tsx`: ações rápidas filtradas pelos módulos e permissão de gestão.
- `src/components/ui/segmented-tabs.test.tsx`: ligação tab/painel, roving tabindex e navegação por setas/Home/End.
- `src/components/ui/form-controls.test.tsx`: campos de data, hora, número, seleção e ficheiro com classes de contenção móvel (`min-w-0`, `max-w-full`, `appearance-none`).
- `src/components/ui/skeletons.test.tsx`: esqueletos acessíveis de login, privacidade, estado e páginas offline com `role="status"`, `aria-busy` e shimmer.
- `src/lib/home/first-steps.test.ts`: passos da Home conforme o papel e os módulos ativos, estado `Ignorar` em memória local por utilizador e limpeza no logout, e espera pelo tour de instalação PWA no telemóvel.
- `src/components/home/home-first-steps.test.tsx`: primeiros passos não aparecem antes de confirmar o primeiro acesso.
- `src/lib/pwa/install-tour-session.test.ts`: os primeiros passos esperam pelo tour de instalação no telemóvel e aparecem logo no computador ou em modo instalado.
- `src/components/ui/empty-state.test.tsx`: título como `h1` quando o estado vazio é o conteúdo principal.
- `src/components/events/event-song-row.test.tsx`: rótulos de tom e remoção específicos por música.
- `src/components/system/status-screen.test.tsx`: estados 404 e erro de rota, ações de recuperação e referência de erro.
- `src/components/layout/theme-toggle.test.tsx`: label estável e ícones do alternador de tema.
- `src/lib/brand/favicon.test.ts`: ícones predefinidos, favicon personalizado e limpeza de links antigos.
- `src/lib/theme/themes.test.ts`: esquemas claros/escuros, parse e migração das cores antigas e script precoce.
- `src/lib/storage/image-validation.test.ts`: leitura de dimensões de PNG, JPEG, WEBP, ICO e SVG, limites das logos pequena/grande e do favicon e rejeição de ficheiros inválidos.
- `src/lib/navigation/organization-admin.test.ts`: administração visível apenas a admins/master fora de suborganizações.
- `src/lib/metadata.test.ts`: metadados de página e Open Graph/Twitter.
- `src/lib/notifications/policy.test.ts`: fusos horários, horário padrão, lembretes, chaves de idempotência e backoff.
- `src/lib/notifications/queries.test.ts`: construção de itens da central de notificações para setlist e sugestões.
- `src/lib/notifications/permission.test.ts`: rótulos e tons do estado de permissão de notificações (autorizada, negada, não solicitada, indisponível) e cópia do banner de lembretes para telemóvel e computador.
- `src/lib/pwa/install-tutorial.test.ts`: deteção de plataforma/navegador, exibição só no telemóvel fora do modo standalone e passos do tour por navegador.
- `src/components/pwa/install-tour-dialog.test.tsx`: diálogo modal acessível, primeiro passo, fecho e cópia do endereço no iPhone fora do Safari.
- `worker/src/notifications.test.ts`: mensagens de publicação/lembrete e revogação de inscrições 404/410.
- `src/lib/sharing/policy.test.ts`: tokens aleatórios, visibilidade de eventos finalizados e rotas públicas.
- `src/lib/security/secret-scan.test.ts`: deteção de segredos reais e tolerância a placeholders.
- `src/lib/repertoire/import.test.ts`: parsing de URLs de playlist e análise de duplicados/problemas.
- `src/lib/repertoire/csv.test.ts`: exportação e importação CSV, aspas, cabeçalhos alternativos, separador ponto e vírgula e linhas incompletas.
- `src/lib/repertoire/media.test.ts`: validação de URLs YouTube e Spotify para preview inline, rejeição de domínios/IDs inválidos e mapeamento de links de sugestões para os campos de versão.
- Verificação de segredos em ficheiros versionados: `pnpm check:secrets`.

- `src/lib/env.test.ts`: Validação de variáveis de servidor e públicas, protocolos `postgres://`/`postgresql://`, formato `HH:MM` e fallbacks.
- `src/lib/cache/tags.test.ts`: Geração determinística de cache tags e lista explícita de domínios não cacheáveis.
- `src/app/manifest.test.ts`: Validação do Web App Manifest (`standalone`, `start_url`, `scope`, ícones).
- `worker/src/logger.test.ts`: Redação de chaves sensíveis nos logs estruturados do worker.
- `src/lib/security/rate-limit.test.ts`: script Lua atómico (`INCR`, `PEXPIRE`, `PTTL`), contador partilhado, `Retry-After`, operação de consumo do Better Auth, fallback em memória em erro/timeout, chaves com hash e prioridade dos cabeçalhos de IP.
- `src/lib/security/audit.test.ts`: sanitização de metadados de auditoria sem tokens, palavras-passe, chaves, corpos de email ou dados de push.
- `src/proxy.test.ts`: limites por IP em mutações, prioridade de `x-vercel-forwarded-for`, limite mais apertado em convites, isolamento entre IPs e exclusão do Better Auth do limite do proxy.
- `src/lib/env.test.ts`: validação de `rediss://`, prefixo de chaves, retenções, override controlado de `BREVO_API_URL` e fallbacks.
- `worker/src/retention.test.ts`: limites de retenção e limpeza apenas de jobs terminais, logs e auditoria.
- `src/lib/sharing/ics.test.ts`: RFC 5545, CRLF, dobra a 75 octetos, escape, dia inteiro, UID/SEQUENCE e mudança de hora em março e outubro.
- `src/lib/sharing/qr.test.ts`: geração local do QR em SVG.
- `worker/src/notifications.test.ts`: payloads de alteração, cancelamento, indisponibilidade/disponibilidade por evento, ensaios substituídos/atualizados/cancelados, decisões de setlist, sugestões de louvores, remoção de sugestão, substituição de membro e pedidos de adesão com deep link.
- `src/integration/database.test.ts`: agrupamento de `event_updated`, recálculo de lembretes, cancelamento idempotente e notificações de indisponibilidade/disponibilidade para administradores.
- `src/lib/home/*` e ações da home: validação de avisos, dízimos/ofertas e sugestões.
- `src/lib/auth/invite-links.test.ts`: geração/hash de tokens, expiração de 1 hora e revogação de links de convite.
- `src/lib/organizations/context.test.ts`: organizações do utilizador, seleção por cookie, fallback e ausência de organização.
- `src/lib/offline/db.test.ts`: adaptador IndexedDB com `fake-indexeddb`, snapshot por utilizador, isolamento por prefixo e limpeza.
- `src/app/home/actions.test.ts`: apagar e limpar sugestões de louvores, validação de identificadores, auditoria e obrigatoriedade dos dados em dízimos/ofertas.
- `src/app/privacidade/page.test.tsx`: conteúdo da política de privacidade, dados atuais (incluindo avatar), retenção e contacto.
- `src/lib/organizations/master-overview.test.ts`: agregação de organizações principais, membros totais com suborganizações, ordenação e módulos normalizados.
- `src/lib/home/settings.test.ts`: filtragem de opções de dízimos/ofertas sem método ou dados.
- `src/app/admin/membros/actions.test.ts`: confirmação explícita, permissões e limpeza de dados na anonimização; criação, remoção e atribuição de ministérios com resultados para toast.
- `src/app/eventos/actions.test.ts`: resultados das ações de estado, edição, duplicação, exclusão, gestão de equipa, indisponibilidade por evento e bloqueio após substituição.
- `src/app/repertorio/actions.test.ts`: criação, atualização e exclusão de músicas e versões com limpeza de cache.
- `src/app/convite/[token]/actions.test.ts`: aceitação de convite sem redirecionamento no servidor, validação de convite e erro de início de sessão.

## Testes de Integração (PostgreSQL)

Requer PostgreSQL local (`docker compose up -d` e `pnpm db:migrate`):

```bash
pnpm test:integration
```

Cobre sincronização/idempotência/reagendamento de jobs de notificação, revogação imediata de links públicos e preservação de snapshots do setlist. No CI é usado um serviço PostgreSQL 17 com migrations antes dos testes.

## Cobertura, Drift e CI

```bash
pnpm test:coverage
pnpm exec drizzle-kit check
pnpm exec drizzle-kit generate --name ci-drift
test -z "$(git status --porcelain -- drizzle)"
```

Os thresholds de cobertura em `vitest.config.ts` impedem regressões face à linha de base (linhas 54%, funções 51%, branches 48%, statements 53%). O CI usa `git status --porcelain` para detetar migrations novas não rastreadas, não apenas alterações em ficheiros existentes, e corre `pnpm audit --prod --audit-level=high`.

## E2E, Acessibilidade e Email Local

```bash
pnpm exec playwright install chromium
pnpm build
pnpm test:e2e
```

O Playwright sobe a app de produção na porta `3100` e um servidor local de email na porta `4010` (`scripts/e2e-email-server.ts`). O `globalSetup` cria uma base de dados temporária `cantico_e2e_<pid>_<timestamp>` no mesmo PostgreSQL, aplica as migrações e o seed (`scripts/e2e-seed.ts`) e o `globalTeardown` apaga-a no fim, sem tocar na base de desenvolvimento. O utilizador PostgreSQL usado nos testes precisa de permissão `CREATEDB`. O fluxo cobre login, criação e finalização de evento, partilha pública com QR e ICS, página pública, expansão de eventos na Agenda, PWA offline com IndexedDB e limpeza no logout, filtro de membros por organização, recuperação de palavra-passe com extração do link no email capturado, headers `no-store`/`no-referrer`/CSP, e axe nas páginas de login, evento, partilha pública, repertório, agenda, administração, offline e privacidade.

Para a recuperação de palavra-passe em E2E, `BREVO_API_URL` aponta para o servidor local com `BREVO_API_URL_ALLOW_OVERRIDE=true`, `BETTER_AUTH_URL` e `NEXT_PUBLIC_APP_URL` apontam para a origem de teste e as chaves são fictícias. Fora de produção o override de `BREVO_API_URL` é permitido; em produção exige a flag explícita.

## Verificações Adicionais (CI)

```bash
pnpm typecheck
pnpm lint
pnpm format:check
pnpm build
```

`pnpm lint` corre ESLint em modo estrito (`--max-warnings=0`) e `pnpm format:check` valida a formatação com Prettier. `pnpm build` aplica primeiro as migrations pendentes (`drizzle-kit migrate`) e só depois gera o build de produção. No CI, a etapa de migrations já corre antes dos testes de integração, pelo que a repetição no build é idempotente. O E2E corre depois do build, com PostgreSQL do serviço.
