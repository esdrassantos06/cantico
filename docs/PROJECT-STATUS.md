# Estado do Projeto

- **Fase atual**: Fase 3: Repertório Musical (concluída)
- **Última fase concluída**: Fase 3: Repertório Musical
- **Workspace**: `/Volumes/Z Code/programming/louvor-app`

## Funcionalidades Concluídas
- Fase 1: fundação Next.js 16, Tailwind, shadcn/ui, Impeccable, validação de ambiente, Drizzle + PostgreSQL, cache, PWA base, health check, worker, CI e Vitest.
- Fase 2: Better Auth com Drizzle, papéis `admin`/`user`, convites via Brevo, login email/senha e Google, sessões 90d/30d, proteção de rotas e `/admin/convites`.
- Fase 3: repertório Oficial e Externas com versões por link, busca, CRUD administrativo, cache por tags e tom preferido por utilizador.

## Funcionalidades em Desenvolvimento
- Nenhuma (Fase 3 concluída, pronta para iniciar a Fase 4: Eventos, Setlists e Escalas).

## Últimas Migrations
- `drizzle/0000_demonic_baron_strucker.sql` (`installation_setting`)
- `drizzle/0001_soft_lifeguard.sql` (`user`, `session`, `account`, `verification`, `invitation`)
- `drizzle/0002_flashy_shocker.sql` (`song`, `song_version`, `user_song_preference`)
- `drizzle/0003_quick_maggott.sql` (`song_version.label` e `performer` opcionais)

## Últimas Decisões Arquiteturais
- Repertório usa um modelo `song` com `bank` (`official`/`external`) e cache partilhado invalidado por tags.
- Preferências pessoais de tom ficam fora do cache partilhado.
- Gestão de músicas e versões é exclusiva de `admin`; consulta e preferência são para todos os utilizadores autenticados.

## Instruções para Retomar o Desenvolvimento
1. Entrar em `/Volumes/Z Code/programming/louvor-app`.
2. Confirmar que `pnpm typecheck && pnpm lint && pnpm test && pnpm build` passam.
3. Aplicar migrations com `pnpm db:migrate`.
4. Iniciar a **Fase 4: Eventos, Setlists e Escalas**.
