# Estado do Projeto

- **Fase atual**: Fase 7: Testes, Segurança e Produção (automação concluída; verificações manuais de dispositivos e deploy pendentes)
- **Última fase concluída**: Fase 7: Testes, Segurança e Produção
- **Workspace**: `/Volumes/Z Code/programming/louvor-app`

## Funcionalidades Concluídas
- Fase 1: fundação Next.js 16, Tailwind, shadcn/ui, Impeccable, ambiente, Drizzle + PostgreSQL, cache, PWA base, health check, worker, CI e Vitest.
- Fase 2: Better Auth, papéis `admin`/`user`, convites via Brevo, login email/senha e Google, proteção de rotas e `/admin/convites`.
- Fase 3: repertório Oficial e Externas com versões por link, busca MiniSearch, CRUD administrativo, cache por tags e tom preferido.
- Fase 4: eventos, duplicação sem data, equipe e permissões contextuais, setlist com limites, drag tátil, snapshots, histórico e perfil real.
- Fase 5: PWA push, inscrições por dispositivo, tutorial Android/iPhone/Desktop, agendamentos persistentes e worker independente.
- Fase 6: links públicos de eventos finalizados com tokens seguros/revogáveis e páginas públicas de músicas.
- Fase 7: 43 testes unitários, verificação de segredos no CI, cabeçalhos de segurança, auditoria de dependências e documentação de deploy/backups/monitorização.
- UI: tema claro/escuro/automático com `next-themes`, tom obrigatório no setlist e melhorias de seleção/drag em mobile.

## Funcionalidades em Desenvolvimento
- Fase 7 concluída em código/automação; faltam verificações manuais em dispositivos reais, deploy, backups automáticos e alertas operacionais.

## Pendências Conhecidas
- Verificações manuais: Android/iPhone reais, Web Push em segundo plano, deploy Vercel/Coolify e teste de restauro de backup.
- Fase 8: gestão avançada de membros, ministérios, calendário/escalas mensais, agenda pessoal, substituições, importação em lote de músicas (playlist YouTube/Spotify) com verificação, tom original, cifras do CifraClub com verificação e revisão visual Impeccable em todas as páginas (mobile-first).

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
4. Executar o checklist de produção em `docs/DEPLOYMENT.md`.
5. Iniciar a **Fase 8: Funcionalidades avançadas** após validação em produção.
