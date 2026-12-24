# Estado do Projeto

- **Fase atual**: Fase 2 — Autenticação e Permissões (concluída)
- **Última fase concluída**: Fase 2 — Autenticação e Permissões
- **Workspace**: `/Volumes/Z Code/programming/louvor-app`

## Funcionalidades Concluídas
- Fase 1: scaffolding Next.js 16, Tailwind, shadcn/ui, Impeccable, validação de ambiente, Drizzle + PostgreSQL, cache, PWA base, health check, worker, CI e Vitest.
- Better Auth com Drizzle, papéis `admin`/`user`, cadastro público desativado e convites via Brevo.
- Login por email/senha e Google, aceitação de convite em `/convite/[token]` e área `/admin/convites`.
- Sessões de 90 dias com renovação a cada 30 dias.
- Proteção de rotas com `src/proxy.ts` e verificação de sessão/papel em `src/lib/auth/session.ts`.
- Script `pnpm auth:create-admin` para criar o primeiro administrador.

## Funcionalidades em Desenvolvimento
- Nenhuma (Fase 2 concluída, pronta para iniciar a Fase 3 — Repertório Musical).

## Últimas Migrations
- `drizzle/0000_demonic_baron_strucker.sql` (`installation_setting`)
- `drizzle/0001_soft_lifeguard.sql` (`user`, `session`, `account`, `verification`, `invitation`)

## Últimas Decisões Arquiteturais
- Sessões configuradas com `expiresIn: 90d` e `updateAge: 30d`.
- Convites são de uso único, expiram em 7 dias e são consumidos na mesma transação que cria o utilizador.
- OAuth só provisiona contas para emails com convite pendente ou utilizador existente.

## Instruções para Retomar o Desenvolvimento
1. Entrar em `/Volumes/Z Code/programming/louvor-app`.
2. Confirmar que `pnpm typecheck && pnpm lint && pnpm test && pnpm build` passam.
3. Criar o primeiro administrador com `ADMIN_EMAIL=... ADMIN_PASSWORD=... pnpm auth:create-admin`.
4. Iniciar a **Fase 3 — Repertório Musical**.
