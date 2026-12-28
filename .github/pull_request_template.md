## Resumo

Descreve o que muda e porquê.

## Tipo de alteração

- [ ] Correção (`fix`)
- [ ] Funcionalidade (`feat`)
- [ ] Documentação (`docs`)
- [ ] Refatoração (`refactor`)
- [ ] Outra (`chore`, `test`, `ci`, ...)

## Como testar

Passos para reproduzir ou validar a alteração.

## Checklist

- [ ] Testes adicionados ou atualizados e `pnpm test` passa
- [ ] `pnpm typecheck` passa
- [ ] `pnpm lint` passa
- [ ] `pnpm format:check` passa
- [ ] `pnpm check:secrets` passa
- [ ] Migrations revistas (se aplicável) e `pnpm test:integration` passa
- [ ] Documentação em `docs/` e `README.md` atualizada
- [ ] `docs/CHANGELOG.md` atualizado
- [ ] Versão em `package.json` e `worker/package.json` atualizada
- [ ] Sem segredos nem ficheiros `.env*` reais no diff
