# Estado do Projeto

- **Fase atual**: Fase 4: Eventos, Setlists e Escalas (concluída)
- **Última fase concluída**: Fase 4: Eventos, Setlists e Escalas
- **Workspace**: `/Volumes/Z Code/programming/louvor-app`

## Funcionalidades Concluídas
- Fase 1: fundação Next.js 16, Tailwind, shadcn/ui, Impeccable, validação de ambiente, Drizzle + PostgreSQL, cache, PWA base, health check, worker, CI e Vitest.
- Fase 2: Better Auth com Drizzle, papéis `admin`/`user`, convites via Brevo, login email/senha e Google, proteção de rotas e `/admin/convites`.
- Fase 3: repertório Oficial e Externas com versões por link, busca, CRUD administrativo, cache por tags e tom preferido por utilizador.
- Fase 4: eventos com duplicação sem data, equipe e atribuições, permissão contextual de ministro, setlist numerado e categorias especiais, limites de externas, tom por evento, snapshots, histórico, perfil real (nome, tags de instrumentos, tons preferidos) e pesquisa MiniSearch.

## Funcionalidades em Desenvolvimento
- Nenhuma (Fase 4 concluída; aguardar revisão antes da Fase 5).

## Pendências Conhecidas
- Fase 5: PWA e notificações push (worker, agendamentos, tutorial por dispositivo).
- Fase 6: compartilhamento público de eventos e páginas de músicas.
- Fase 7: testes de integração, dispositivos reais, auditoria e produção.
- Fase 8: funcionalidades avançadas de membros, ministérios, disponibilidade, calendário e substituições.

## Últimas Migrations
- `drizzle/0000_demonic_baron_strucker.sql` (`installation_setting`)
- `drizzle/0001_soft_lifeguard.sql` (autenticação e `invitation`)
- `drizzle/0002_flashy_shocker.sql` (`song`, `song_version`, `user_song_preference`)
- `drizzle/0003_quick_maggott.sql` (`label`/`performer` opcionais)
- `drizzle/0004_quiet_gabe_jones.sql` (`event`, `event_minister`, `event_song`, `user_instrument_tag`)

## Últimas Decisões Arquiteturais
- Repertório usa `song.bank` para os dois bancos independentes.
- Eventos e setlist usam snapshots em `event_song`; não entram em cache partilhado.
- Permissão de ministro é contextual por evento (`event_minister.is_minister`).
- Pesquisa local com MiniSearch e debounce; reordenação por drag and drop tátil com `@dnd-kit`.

## Instruções para Retomar o Desenvolvimento
1. Entrar em `/Volumes/Z Code/programming/louvor-app`.
2. Confirmar que `pnpm typecheck && pnpm lint && pnpm test && pnpm build` passam.
3. Aplicar migrations com `pnpm db:migrate`.
4. Iniciar a **Fase 5: PWA e notificações** após autorização.
