# Guia para Contribuidores e Agentes

Este repositório é público e pode ser usado por qualquer pessoa ou agente de IA que contribua para o Cântico. Segue estas regras em todas as alterações.

## Contexto do projeto

- Aplicação Next.js 16 (App Router, React 19, TypeScript) para repertório, eventos, escalas e notificações de ministérios de louvor.
- PostgreSQL com Drizzle ORM e migrations versionadas em `drizzle/`.
- Better Auth para autenticação, Brevo para emails, worker Node.js separado em `worker/`.
- Documentação de referência em `docs/` (arquitetura, autenticação, base de dados, segurança, testes, deploy, regras de negócio e changelog).

## Antes de começar

Lê a documentação relevante antes de alterar código, regras ou infraestrutura:

1. `README.md` para setup, scripts e visão geral.
2. `CONTRIBUTING.md` para o fluxo de trabalho, convenções de commits, PRs e verificações obrigatórias.
3. `docs/ARCHITECTURE.md` e `docs/BUSINESS-RULES.md` para perceber como a aplicação está organizada e que regras não podem quebrar.
4. Os restantes documentos de `docs/` conforme o tema (consulta a tabela em "Documentação por tipo de alteração"), incluindo `DESIGN.md`, `PRODUCT.md` e `docs/I18N.md` quando a alteração toque interface, produto ou traduções.
5. `SECURITY.md` e `CODE_OF_CONDUCT.md` para vulnerabilidades e conduta.
6. Os templates em `.github/ISSUE_TEMPLATE/` e `.github/pull_request_template.md` antes de abrir issues ou PRs.

Segue sempre `CONTRIBUTING.md`; este guia resume e complementa essas regras.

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

Segue o fluxo de `CONTRIBUTING.md`: cria uma branch descritiva a partir de `main`, escreve primeiro os testes que descrevem o comportamento esperado e confirma que falham, implementa a alteração, atualiza a documentação e só depois fecha com as verificações abaixo.

1. **Testar**: adiciona ou atualiza testes para o comportamento alterado e corre `pnpm test`.
2. **Verificar tipos**: `pnpm typecheck`.
3. **Lint**: `pnpm lint`.
4. **Formatação**: `pnpm format:check` (usa `pnpm format` para corrigir).
5. **Segredos**: `pnpm check:secrets`.
6. **Build**: corre `pnpm build` quando a alteração tocar rotas, cache ou o processo de build.
7. **Documentação**: atualiza os documentos afetados em `docs/` e o `README.md` quando o comportamento, setup ou comandos mudarem. A documentação faz parte da alteração, não é opcional.
8. **Versão e changelog**: atualiza `version` em `package.json` e `worker/package.json` (SemVer) e regista a alteração em `docs/CHANGELOG.md` numa secção com a versão e a data (ex.: `## [1.33.1] - 2026-12-28`). Ao abrir um PR, não usar `[Não lançado]`: colocar sempre a versão e a data. Usa bump de patch para correções, minor para funcionalidades novas compatíveis e major para breaking changes.
9. **Grafo (se instalado)**: corre `graphify update .` para manter `graphify-out/` atualizado. A pasta é ignorada pelo Git; se a ferramenta não existir no ambiente, salta este passo.
10. **Commit**: segue as convenções de commit abaixo. Não faças push sem autorização explícita de quem pediu a alteração.

Para alterações de base de dados, corre também `pnpm test:integration` com PostgreSQL ativo e inclui as migrations geradas por `pnpm db:generate`.

## Convenções de commit

- Usa Conventional Commits em português, como em `CONTRIBUTING.md`: `feat: ...`, `fix: ...`, `docs: ...`, `refactor(scope): ...`, `test(scope): ...`, `chore(scope): ...`, `ci(scope): ...`.
- Breaking changes usam `!` depois do tipo ou scope e um footer `BREAKING CHANGE:` a explicar a alteração.
- Escreve mensagens claras e ativas, sem em-dashes, exclamações nem linguagem de marketing.
- Não adiciones trailers de atribuição por IA nem referências a ferramentas nos commits.
- Mantém o histórico limpo: um commit por tema lógico e revê o diff antes de commitar.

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

## Estrutura de branch, issues e PRs

- Cria branches a partir de `main` com nome descritivo: `feat/<descricao>`, `fix/<descricao>`, `docs/<descricao>` ou `chore/<descricao>`.
- Um PR resolve um único tema. Preenche o `.github/pull_request_template.md` com o resumo, o tipo de alteração, os passos para testar e todo o checklist marcado conforme aplicável.
- A descrição do PR explica o problema, a solução, os testes executados e os documentos e versões atualizados, em português claro.
- Antes de pedir revisão, confirma que todo o checklist do template passa, incluindo `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm check:secrets`, `pnpm test:integration` quando houver base de dados e `pnpm build` quando aplicável, e que não há segredos nem ficheiros `.env*` reais no diff.
- Usa os templates em `.github/ISSUE_TEMPLATE/` para bugs e sugestões; vulnerabilidades seguem `SECURITY.md` sem issue pública.
- O CI executa typecheck, lint, verificação de segredos, testes unitários, migrations, testes de integração e build. Não abras PR com verificações obrigatórias a falhar.
- Consulta `CONTRIBUTING.md` para o fluxo completo de contribuição e `CODE_OF_CONDUCT.md` para as regras de conduta.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
