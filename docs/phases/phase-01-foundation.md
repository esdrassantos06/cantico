# Fase 1: Fundação e Infraestrutura

## 1. Objetivo da Fase

Estabelecer a base técnica, de segurança, visual, de base de dados, PWA, worker independente, CI e documentação para suportar todas as fases seguintes sem retrabalho.

## 2. O que foi efetivamente implementado

- Aplicação Next.js 16.5.3 com App Router, TypeScript e Tailwind CSS v4.
- Inicialização do shadcn/ui (`components.json`, `src/components/ui/button.tsx`, `src/lib/utils.ts`).
- Identidade visual Impeccable (`PRODUCT.md`, `DESIGN.md`, `src/app/globals.css`, `src/components/layout/app-shell.tsx`).
- Validação de variáveis de ambiente com Zod (`src/lib/env.ts`) e `.env.example`.
- Configuração do Drizzle ORM + PostgreSQL (`drizzle.config.ts`, `src/lib/db/index.ts`, `src/lib/db/schema.ts`, `docker-compose.yml`) e migration inicial.
- Estratégia de cache centralizada (`src/lib/cache/tags.ts`, `src/lib/cache/index.ts`).
- Fundação PWA (`src/app/manifest.ts`, `public/sw.js`, `src/components/pwa/sw-register.tsx`, `public/icons/*.png`).
- Health check (`src/app/api/health/route.ts`).
- Worker independente (`worker/package.json`, `worker/tsconfig.json`, `worker/Dockerfile`, `worker/src/index.ts`, `worker/src/logger.ts`).
- CI no GitHub Actions (`.github/workflows/ci.yml`) e testes unitários Vitest.

## 3. Ficheiros Criados / Alterados Principais

- `PRODUCT.md`, `DESIGN.md`: Verdade de produto e sistema visual Impeccable.
- `.env.example`, `src/lib/env.ts`: Contrato e validação de segredos/configuração.
- `drizzle.config.ts`, `src/lib/db/schema.ts`, `src/lib/db/index.ts`, `drizzle/0000_demonic_baron_strucker.sql`: Persistência e migration inicial.
- `src/lib/cache/tags.ts`, `src/lib/cache/index.ts`: Tags de cache e lista de domínios não cacheáveis.
- `src/app/manifest.ts`, `public/sw.js`, `src/components/pwa/sw-register.tsx`, `public/icons/*`: Base PWA.
- `src/app/api/health/route.ts`: Verificação de saúde sem vazamento de segredos.
- `worker/*`: Estrutura independente do worker de notificações.
- `.github/workflows/ci.yml`: Pipeline de CI (sem cron jobs).

## 4. Base de Dados e Migrations

- Criada a tabela `installation_setting` em `src/lib/db/schema.ts`.
- Gerada a migration `drizzle/0000_demonic_baron_strucker.sql` via `pnpm db:generate`.

## 5. Segurança e Permissões

- Segredos validados no servidor apenas em `serverEnvSchema`.
- `DATABASE_SSL=true` aplica `rejectUnauthorized: true`.
- `worker/Dockerfile` usa utilizador não-root e não expõe portas.
- `worker/src/logger.ts` redige automaticamente campos sensíveis.
- `NON_CACHEABLE_DOMAINS` documenta e protege dados privados contra cache partilhado.

## 6. Dependências Adicionadas

- Produção: `drizzle-orm`, `pg`, `zod`, `lucide-react`, `clsx`, `tailwind-merge`, `class-variance-authority`, `shadcn` (CLI init).
- Desenvolvimento: `drizzle-kit`, `@types/pg`, `vitest`, `tsx`, `@vitejs/plugin-react`.

## 7. Testes e Verificações

Executados com:

- `pnpm typecheck`
- `pnpm lint`
- `pnpm test`
- `pnpm build`

## 8. Decisões Técnicas

- Uso de `pg` (`node-postgres`) com Drizzle ORM para máxima compatibilidade futura com Better Auth e bloqueios `FOR UPDATE SKIP LOCKED` no worker.
- Uso de `revalidateTag(tag, { expire: 0 })` alinhado ao Next.js 16.5.3 com `cacheComponents: true`.

## 9. Limitações Conhecidas e Pendências

- As tabelas de autenticação, repertório, eventos e notificações serão adicionadas nas Fases 2 a 5.
- O worker atual executa apenas verificação de conectividade (`SELECT 1`), aguardando o schema de `notification_job` na Fase 5.

## 10. Próxima Fase

- **Fase 2 (Autenticação e Permissões)**: Better Auth, convites via Brevo, login email/palavra-passe e Google, papéis `admin`/`user`, sessões 90d/30d e proteção de rotas/ações.
