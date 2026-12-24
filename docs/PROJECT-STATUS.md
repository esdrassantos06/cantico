# Estado do Projeto

- **Fase atual**: Fase 1 — Fundação e Infraestrutura (aguardando revisão para avançar à Fase 2)
- **Última fase concluída**: Fase 1 — Fundação e Infraestrutura
- **Workspace**: `/Volumes/Z Code/programming/louvor-app`

## Funcionalidades Concluídas
- Scaffolding Next.js 16.5.3 + TypeScript + Tailwind v4 + shadcn/ui + Impeccable.
- Validação de variáveis de ambiente com Zod (`src/lib/env.ts`) e `.env.example`.
- Drizzle ORM + PostgreSQL + migration inicial `0000_demonic_baron_strucker.sql`.
- Estratégia de cache para Next.js 16 (`src/lib/cache/`).
- Manifest PWA, Service Worker base e ícones PNG.
- Endpoint `GET /api/health`.
- Worker independente em `worker/` com `Dockerfile` e logger com redação de segredos.
- CI no GitHub Actions e testes unitários em Vitest.

## Funcionalidades em Desenvolvimento
- Nenhuma (Fase 1 concluída, aguardando aprovação para iniciar a Fase 2 — Autenticação e Permissões).

## Últimas Migrations
- `drizzle/0000_demonic_baron_strucker.sql` (`installation_setting`)

## Últimas Decisões Arquiteturais
- Next.js 16.5.3 com `cacheComponents: true` utiliza `revalidateTag(tag, { expire: 0 })` para invalidação imediata.
- Worker isolado em `worker/` usando `pg` + `zod` sem expor porta HTTP, acionado por Cron do Coolify.
- Identidade visual `Operate` com pedra quente (`#faf9f6`) no tema claro, ardósia (`#121417`) no escuro e verde-petróleo (`#145349`) como cor primária.

## Instruções para Retomar o Desenvolvimento
1. Entrar em `/Volumes/Z Code/programming/louvor-app`.
2. Confirmar que `pnpm typecheck && pnpm lint && pnpm test && pnpm build` passam.
3. Após autorização, iniciar a **Fase 2 — Autenticação e Permissões** (Better Auth, convites via Resend, papéis `admin`/`user`, login Google, sessões 90d/30d).
