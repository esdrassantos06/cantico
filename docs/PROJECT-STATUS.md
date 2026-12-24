# Estado do Projeto

- **Fase atual**: Fase 6: Compartilhamento Público (concluída)
- **Última fase concluída**: Fase 6: Compartilhamento Público
- **Workspace**: `/Volumes/Z Code/programming/louvor-app`

## Funcionalidades Concluídas
- Fase 1: fundação Next.js 16, Tailwind, shadcn/ui, Impeccable, ambiente, Drizzle + PostgreSQL, cache, PWA base, health check, worker, CI e Vitest.
- Fase 2: Better Auth, papéis `admin`/`user`, convites via Brevo, login email/senha e Google, proteção de rotas e `/admin/convites`.
- Fase 3: repertório Oficial e Externas com versões por link, busca MiniSearch, CRUD administrativo, cache por tags e tom preferido.
- Fase 4: eventos, duplicação sem data, equipe e permissões contextuais, setlist com limites, drag tátil, snapshots, histórico e perfil real.
- Fase 5: PWA push, inscrições por dispositivo, tutorial Android/iPhone/Desktop, agendamentos persistentes e worker independente.
- Fase 6: links públicos de eventos finalizados com tokens seguros/revogáveis e páginas públicas de músicas.
- UI: tema claro/escuro/automático com `next-themes`, tom obrigatório no setlist e melhorias de seleção/drag em mobile.

## Funcionalidades em Desenvolvimento
- Nenhuma (Fase 6 concluída; aguardar revisão antes da Fase 7).

## Pendências Conhecidas
- Fase 7: testes de integração, dispositivos reais, auditoria e produção.
- Fase 8: funcionalidades avançadas de membros, ministérios, disponibilidade, calendário e substituições.

## Últimas Migrations
- `drizzle/0000_demonic_baron_strucker.sql` (`installation_setting`)
- `drizzle/0001_soft_lifeguard.sql` (autenticação e `invitation`)
- `drizzle/0002_flashy_shocker.sql` (`song`, `song_version`, `user_song_preference`)
- `drizzle/0003_quick_maggott.sql` (`label`/`performer` opcionais)
- `drizzle/0004_quiet_gabe_jones.sql` (`event`, `event_minister`, `event_song`, `user_instrument_tag`)
- `drizzle/0005_perfect_annihilus.sql` (`push_subscription`, `notification_job`, `notification_log`)
- `drizzle/0006_magical_james_howlett.sql` (`event_share`)

## Últimas Decisões Arquiteturais
- Links públicos usam token aleatório com revogação imediata e verificação por pedido sem cache partilhado.
- Apenas eventos finalizados são acessíveis publicamente.
- Páginas públicas usam DTOs sanitizados sem emails nem dados privados.

## Instruções para Retomar o Desenvolvimento
1. Entrar em `/Volumes/Z Code/programming/louvor-app`.
2. Confirmar que `pnpm typecheck && pnpm lint && pnpm test && pnpm build` passam.
3. Aplicar migrations com `pnpm db:migrate`.
4. Iniciar a **Fase 7: Testes, segurança e produção** após autorização.
