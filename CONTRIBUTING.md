# Como contribuir para o Cântico

Obrigado pelo interesse em contribuir. O Cântico é uma aplicação open source para gestão de repertório, eventos, escalas e notificações de ministérios de louvor. Qualquer igreja pode fazer fork e manter a sua própria instalação.

## Antes de começar

- Lê o `README.md` para o setup local e os scripts disponíveis.
- Consulta `docs/ARCHITECTURE.md`, `docs/BUSINESS-RULES.md` e `AGENTS.md` para perceber a arquitetura, as regras de negócio e o fluxo obrigatório de alterações.
- Para vulnerabilidades de segurança, segue `SECURITY.md` e não abras uma issue pública.
- Ao participar, aceitas o `CODE_OF_CONDUCT.md`.

## Preparar o ambiente

```bash
git clone <url-do-teu-fork>
cd cantico-app
cp .env.example .env.local
pnpm install
docker compose up -d
pnpm db:migrate
pnpm dev
```

Requisitos: Node.js 22+, pnpm 12+ e, opcionalmente, Docker para PostgreSQL local.

## Fluxo de trabalho

1. Cria uma branch a partir de `main` com um nome descritivo: `feat/...`, `fix/...`, `docs/...` ou `chore/...`.
2. Escreve primeiro os testes que descrevem o comportamento esperado e confirma que falham.
3. Implementa a alteração mantendo o estilo do código existente.
4. Atualiza a documentação afetada em `docs/` e no `README.md`.
5. Atualiza `docs/CHANGELOG.md` e a versão em `package.json` e `worker/package.json` (SemVer).
6. Corre as verificações abaixo.
7. Abre um Pull Request com o template preenchido.

## Verificações obrigatórias

```bash
pnpm test
pnpm typecheck
pnpm lint
pnpm check:secrets
```

Se alteraste a base de dados ou a integração com PostgreSQL:

```bash
pnpm db:generate
pnpm test:integration
```

Antes de submeter, confirma que `pnpm build` também passa quando a alteração toca rotas, cache ou build.

## Convenções

### Commits

Usa Conventional Commits em português:

- `feat: adicionar recuperação de senha para administradores`
- `fix: impedir reenvio imediato do email de recuperação`
- `docs: documentar rate limit local`
- `refactor(scope): ...`, `test(scope): ...`, `chore(scope): ...`

Breaking changes usam `!` depois do tipo/scope e um footer `BREAKING CHANGE:`. Não adiciones trailers de atribuição por IA.

### Código

- TypeScript estrito; valida input no servidor com Zod.
- Server Actions verificam sessão, autorização e rate limit conforme o risco da operação.
- Não exponhas segredos nem ficheiros `.env*` reais.
- Migrations são geradas com Drizzle, revistas antes de aplicar e não podem conter operações destrutivas sem confirmação.
- Escreve comentários apenas quando explicam um contrato ou um motivo não óbvio.
- Texto de UI, docs e mensagens em português claro, sem em-dashes nem exclamações.

### Documentação

Toda a alteração de comportamento atualiza a documentação correspondente em `docs/` e o changelog. Consulta a tabela de documentos em `AGENTS.md`.

### Versão

- Patch: correções compatíveis.
- Minor: funcionalidades novas compatíveis.
- Major: mudanças incompatíveis.

A versão é atualizada em `package.json` e `worker/package.json`, e a alteração é registada em `docs/CHANGELOG.md`.

## Issues e Pull Requests

- Usa os templates em `.github/ISSUE_TEMPLATE/` para bugs e sugestões.
- Um Pull Request deve resolver um tema. Descreve o problema, a solução, os testes executados e os documentos atualizados.
- Mantém o histórico de commits limpo e revê o diff antes de pedir revisão.
- O CI executa typecheck, lint, verificação de segredos, testes unitários, migrations, testes de integração e build.

## Segurança e conduta

- Vulnerabilidades: segue `SECURITY.md`.
- Comportamento inadequado: segue `CODE_OF_CONDUCT.md` e contacta os mantenedores através do GitHub.
