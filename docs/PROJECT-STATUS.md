# Estado do Projeto

- **Fase atual**: Fase 5: PWA e Notificações (concluída)
- **Última fase concluída**: Fase 5: PWA e Notificações
- **Workspace**: `/Volumes/Z Code/programming/louvor-app`

## Funcionalidades Concluídas
- Fase 1: fundação Next.js 16, Tailwind, shadcn/ui, Impeccable, validação de ambiente, Drizzle + PostgreSQL, cache, PWA base, health check, worker, CI e Vitest.
- Fase 2: Better Auth com Drizzle, papéis `admin`/`user`, convites via Brevo, login email/senha e Google, proteção de rotas e `/admin/convites`.
- Fase 3: repertório Oficial e Externas com versões por link, busca, CRUD administrativo, cache por tags e tom preferido por utilizador.
- Fase 4: eventos, duplicação sem data, equipe e atribuições, permissão contextual de ministro, setlist com limites de externas e drag tátil, snapshots, histórico, perfil real e pesquisa MiniSearch.
- Fase 5: PWA instalável, Service Worker push, inscrições por dispositivo, tutorial por plataforma, agendamentos persistentes, worker independente com idempotência/retry/backoff e logs de envio.

## Funcionalidades em Desenvolvimento
- Nenhuma (Fase 5 concluída; aguardar revisão antes da Fase 6).

## Pendências Conhecidas
- Fase 6: compartilhamento público de eventos e páginas de músicas.
- Fase 7: testes de integração, dispositivos reais, auditoria e produção.
- Fase 8: funcionalidades avançadas de membros, ministérios, disponibilidade, calendário e substituições.

## Últimas Migrations
- `drizzle/0000_demonic_baron_strucker.sql` (`installation_setting`)
- `drizzle/0001_soft_lifeguard.sql` (autenticação e `invitation`)
- `drizzle/0002_flashy_shocker.sql` (`song`, `song_version`, `user_song_preference`)
- `drizzle/0003_quick_maggott.sql` (`label`/`performer` opcionais)
- `drizzle/0004_quiet_gabe_jones.sql` (`event`, `event_minister`, `event_song`, `user_instrument_tag`)
- `drizzle/0005_perfect_annihilus.sql` (`push_subscription`, `notification_job`, `notification_log`)

## Últimas Decisões Arquiteturais
- Agendamentos persistidos no PostgreSQL; Cron do Coolify executa o worker independente a cada minuto.
- `FOR UPDATE SKIP LOCKED`, chaves de idempotência, backoff e validação de autorização antes do envio.
- Push só no worker com chaves VAPID privadas; cliente usa Service Worker + PushManager nativo.
- Logout revoga a inscrição push do dispositivo atual.

## Instruções para Retomar o Desenvolvimento
1. Entrar em `/Volumes/Z Code/programming/louvor-app`.
2. Confirmar que `pnpm typecheck && pnpm lint && pnpm test && pnpm build` passam.
3. Aplicar migrations com `pnpm db:migrate`.
4. Configurar chaves VAPID e executar o worker via Cron do Coolify.
5. Iniciar a **Fase 6: Compartilhamento público** após autorização.
