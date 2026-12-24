# Changelog

## [0.8.0] - Fase 8: Funcionalidades Avançadas

### Adicionado
- Tabelas `ministry` e `user_ministry` e campos `song.original_key`, `song.chords_url`, `song.chords_verified` (migration `0007_wise_runaways.sql`).
- Gestão de membros e ministérios em `/admin/membros`, links admin no menu de utilizador.
- Agenda mensal `/agenda` com calendário e escalas do utilizador (todos os eventos para admin).
- Substituição de membro em evento com ressincronização de notificações.
- Importação em lote de músicas por playlist YouTube/Spotify ou lista manual, com pré-visualização editável, verificação de duplicados e escolha Oficial/Externas.
- Tom original obrigatório e usado como fallback no setlist; cifra CifraClub opcional com estado verificado.
- Homepage com dados reais em vez de mock e selects com seta/padding global consistente.

## [0.7.0] - Fase 7: Testes, Segurança e Produção

### Adicionado
- `pnpm check:secrets` e `src/lib/security/secret-scan.ts` (também no CI).
- Cabeçalhos de segurança no Next.js e `poweredByHeader: false`.
- Testes adicionais de autenticação, eventos, tags e reordenação (43 testes).
- Documentação de checklist de produção, backups/restauro, monitorização e revisão de segurança.

## [0.6.0] - Fase 6: Compartilhamento Público

### Adicionado
- Tabela `event_share` (migration `0006_magical_james_howlett.sql`) com tokens seguros e revogação imediata.
- Gestão de link público no detalhe do evento (criar, gerar novo, revogar) apenas para admin e eventos finalizados.
- Páginas públicas `/partilhar/eventos/[token]` e `/partilhar/musicas/[songId]` somente de leitura e sem dados privados.
- Libertação de `/partilhar/*` no `proxy`.
- Tema claro/escuro/automático com `next-themes` (provider no layout e toggle na sidebar/header).
- Tom obrigatório ao adicionar música ao setlist; bloqueio do botão até selecionar música/versão; desseleção por novo clique; cursor `not-allowed` em controlos desativados.

## [0.5.0] - Fase 5: PWA e Notificações

### Adicionado
- Tabelas `push_subscription`, `notification_job` e `notification_log` (migration `0005_perfect_annihilus.sql`).
- Service Worker push, tutorial adaptado a Android/iPhone/desktop e gestão de inscrições por dispositivo em `/notificacoes`.
- Agendamentos persistentes na publicação, 24h antes e no dia do evento, com fuso `APP_TIMEZONE` e `DEFAULT_EVENT_TIME`.
- Worker independente com `FOR UPDATE SKIP LOCKED`, idempotência, tentativas limitadas, backoff, validação de destinatário e monitorização por logs/consultas.
- Revogação da inscrição do dispositivo atual no logout.

## [0.4.0] - Fase 4: Eventos, Setlists e Escalas

### Adicionado
- Tabelas `event`, `event_minister`, `event_song` e `user_instrument_tag` (migration `0004_quiet_gabe_jones.sql`).
- CRUD de eventos, duplicação sem data, estados rascunho/finalizado, equipe e atribuições, permissão contextual de ministro.
- Setlist numerado e categorias especiais com limites de externas validados no servidor, bloqueio de músicas repetidas, versões específicas, tom por evento e snapshots.
- Perfil real com edição de nome, tags de instrumentos e tons preferidos; pesquisa MiniSearch com debounce.
- Página `/historico` com eventos finalizados e snapshots; skeletons nas novas páginas.

## [0.3.0] - Fase 3: Repertório Musical

### Adicionado
- Tabelas `song`, `song_version` e `user_song_preference` (migrations `0002_flashy_shocker.sql` e `0003_quick_maggott.sql`).
- Repertório Oficial e Externas com busca, versões por link, cache por tags e tom preferido por utilizador. A primeira versão precisa apenas do link; nome da versão e intérprete ficam opcionais para gravações adicionais.
- Gestão administrativa de músicas e versões em `/repertorio/nova` e `/repertorio/[id]`.
- Formulários com `react-hook-form`, validação `onTouched`, bordos `user-invalid`, erros em slots fixos e limites de tamanho por campo; skeletons nas páginas dinâmicas.

## [0.2.0] - Fase 2: Autenticação e Permissões

### Adicionado
- Better Auth com Drizzle ORM e tabelas `user`, `session`, `account`, `verification` e `invitation` (migration `0001_soft_lifeguard.sql`).
- Login por email/senha e Google, convites via Brevo (plano gratuito, sem domínio próprio), papéis `admin`/`user`, sessões de 90 dias com renovação a cada 30 dias.
- Páginas `/login`, `/convite/[token]` e `/admin/convites`, proteção de rotas em `src/proxy.ts` e DAL em `src/lib/auth/session.ts`.
- Script `pnpm auth:create-admin` para o primeiro administrador.

## [0.1.0] - Fase 1: Fundação e Infraestrutura

### Adicionado
- Projeto Next.js 16.5.3 (App Router, TypeScript, Tailwind CSS v4) com shadcn/ui e identidade visual Impeccable (`PRODUCT.md`, `DESIGN.md`, `globals.css`).
- Shell mobile-first em modo `Operate` (`AppShell` com navegação inferior móvel e barra lateral em desktop).
- Validação de ambiente com Zod (`src/lib/env.ts`) e `.env.example`.
- Configuração do Drizzle ORM com PostgreSQL (`src/lib/db/`) e migration inicial `drizzle/0000_demonic_baron_strucker.sql` (`installation_setting`).
- Estratégia de cache com tags centralizadas (`src/lib/cache/`).
- Fundação PWA: `src/app/manifest.ts`, `public/sw.js`, `SwRegister` e ícones PNG (`192x192`, `512x512`, `180x180`).
- Endpoint de saúde `GET /api/health`.
- Worker independente em `worker/` com logger seguro e `worker/Dockerfile` não-root.
- Pipeline de CI no GitHub Actions (`.github/workflows/ci.yml`) e suíte Vitest.
