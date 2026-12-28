# Guia para Contribuidores e Agentes

Este repositório é público e pode ser usado por qualquer pessoa ou agente de IA que contribua para o Cântico. Segue estas regras em todas as alterações.

## Contexto do projeto

- Aplicação Next.js 16 (App Router, React 19, TypeScript) para repertório, eventos, escalas e notificações de ministérios de louvor.
- PostgreSQL com Drizzle ORM e migrations versionadas em `drizzle/`.
- Better Auth para autenticação, Brevo para emails, worker Node.js separado em `worker/`.
- Documentação de referência em `docs/` (arquitetura, autenticação, base de dados, segurança, testes, deploy, regras de negócio e changelog).

## Setup rápido

```bash
cp .env.example .env.local
docker compose up -d        # opcional: PostgreSQL local
pnpm install
pnpm db:migrate
pnpm dev
```

Requisitos: Node.js 22+, pnpm 12+ e Docker apenas se usares a base de dados local.

## Fluxo obrigatório antes de terminar qualquer tarefa

1. **Testar**: adiciona ou atualiza testes para o comportamento alterado e corre `pnpm test`.
2. **Verificar tipos**: `pnpm typecheck`.
3. **Lint**: `pnpm lint`.
4. **Segredos**: `pnpm check:secrets`.
5. **Documentação**: atualiza os documentos afetados em `docs/` e o `README.md` quando o comportamento, setup ou comandos mudarem. A documentação faz parte da alteração, não é opcional.
6. **Versão e changelog**: atualiza `version` em `package.json` e `worker/package.json` (SemVer) e regista a alteração em `docs/CHANGELOG.md` numa secção com a versão e a data (ex.: `## [1.33.1] - 2026-12-28`). Ao abrir um PR, não usar `[Não lançado]`: colocar sempre a versão e a data. Usa bump de patch para correções, minor para funcionalidades novas compatíveis e major para breaking changes.
7. **Grafo (se instalado)**: corre `graphify update .` para manter `graphify-out/` atualizado. A pasta é ignorada pelo Git; se a ferramenta não existir no ambiente, salta este passo.
8. **Commit**: usa Conventional Commits (`feat(scope): ...`, `fix(scope): ...`, `docs: ...`) no idioma do repositório (português). Não faças push sem autorização explícita de quem pediu a alteração.

Para alterações de base de dados, corre também `pnpm test:integration` com PostgreSQL ativo e inclui as migrations geradas por `pnpm db:generate`.

## Convenções de código

- TypeScript estrito; evita `any` e valida input do cliente com Zod no servidor.
- Server Actions validam sessão e autorização dentro da própria action (`requireUser` ou `requireAdmin`). Nunca confies apenas na proteção da página.
- Mutações e operações sensíveis passam pelo rate limit local (`src/lib/security/rate-limit.ts` ou `src/proxy.ts`); o limite é em memória por instância, adequado a abusos simples, mas não é uma garantia distribuída em serverless.
- Server Actions devolvem apenas os dados necessários à UI; não exponhas registos completos da base de dados.
- Queries com Drizzle ORM. Gera migrations com `pnpm db:generate`, abre e revê o SQL antes de aplicar e nunca executes `DROP TABLE`, `DROP COLUMN`, `TRUNCATE` ou operações destrutivas sem confirmação explícita.
- Comentários apenas como documentação de contrato/comportamento ou explicação de um motivo não óbvio. Evita comentários narrativos.
- Texto (docs, UI, commits, PRs) em português claro e ativo, sem em-dashes, sem exclamações e sem palavras genéricas de marketing.
- Mantém os padrões existentes de componentes, formulários, mensagens de erro e cache.

## Documentação por tipo de alteração

| Alteração                                             | Documentos a atualizar                                                   |
| ----------------------------------------------------- | ------------------------------------------------------------------------ |
| Autenticação, sessões, convites, recuperação de senha | `docs/AUTHENTICATION.md`, `docs/SECURITY.md`                             |
| Esquema ou migrations                                 | `docs/DATABASE.md`, `docs/BUSINESS-RULES.md`                             |
| Rotas, cache, arquitetura                             | `docs/ARCHITECTURE.md`                                                   |
| Testes, CI, verificações                              | `docs/TESTING.md`, `.github/workflows/ci.yml`                            |
| Variáveis de ambiente ou setup                        | `.env.example`, `docs/ENVIRONMENT.md`, `README.md`                       |
| Regras de negócio                                     | `docs/BUSINESS-RULES.md`                                                 |
| Deploy, infraestrutura, worker                        | `docs/DEPLOYMENT.md`, `docs/INFRASTRUCTURE.md`, `docs/NOTIFICATIONS.md`  |
| Qualquer alteração relevante                          | `docs/CHANGELOG.md`, `docs/PROJECT-STATUS.md`, versão dos `package.json` |

## Segurança

- Nunca faças commit de segredos ou ficheiros `.env*` reais. Só `.env.example` é versionado.
- Reporta vulnerabilidades conforme `SECURITY.md` na raiz, sem abrir issue pública.
- Mantém rate limiting em endpoints públicos, autenticação e operações com custo (email, importação, escrita na base de dados).
- O `src/proxy.ts` apenas faz verificação otimista de cookie; a autorização real fica sempre nas páginas, actions e camada de dados.

## Estrutura de branch e PR

- Branches: `feat/<descricao>`, `fix/<descricao>`, `docs/<descricao>`, `chore/<descricao>`.
- Um PR por tema, com descrição do que mudou, como foi testado e que docs/versão foram atualizados.
- Usa os templates em `.github/ISSUE_TEMPLATE/` e `.github/pull_request_template.md`.
- Consulta `CONTRIBUTING.md` para o fluxo completo de contribuição.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
