# Fase 7: Testes, Segurança e Produção

## 1. Objetivo da Fase

Reforçar testes automatizados, revisão de segurança, verificação de segredos, documentação de deploy/backups/monitorização e preparar a aplicação para produção.

## 2. O que foi efetivamente implementado

- Suite unitária alargada para 43 testes em 12 ficheiros: autenticação, repertório, eventos, notificações, partilha pública e verificação de segredos.
- Suite de integração PostgreSQL (`pnpm test:integration`) com 3 cenários: idempotência/reagendamento/cancelamento de notificações, revogação imediata de links públicos e imutabilidade de snapshots.
- Script `pnpm check:secrets` para varrer ficheiros versionados à procura de segredos reais, adicionado ao CI.
- Cabeçalhos de segurança no Next.js: `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy` e `poweredByHeader: false`.
- Documentação de checklist de produção, backups/restauração, monitorização e auditoria.
- Revisão das permissões das Server Actions e rotas públicas.
- Execução de `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` e `pnpm audit --audit-level high`.

## 3. Ficheiros Criados e Responsabilidades

- `src/lib/security/secret-scan.ts` e teste: padrões de segredos e placeholders permitidos.
- `scripts/verify-secrets.ts`: verificação de ficheiros versionados via `git ls-files`.
- `docs/phases/phase-07-testing-and-production.md`: este relatório.
- Atualizações em `docs/DEPLOYMENT.md`, `docs/INFRASTRUCTURE.md`, `docs/SECURITY.md`, `docs/TESTING.md`, `docs/PROJECT-STATUS.md`, `docs/CHANGELOG.md` e `README.md`.

## 4. Ficheiros Alterados

- `.github/workflows/ci.yml`: passo `pnpm check:secrets`.
- `next.config.ts`: cabeçalhos de segurança e `poweredByHeader: false`.
- `package.json`: script `check:secrets` e versão 0.7.0.
- `worker/package.json`: versão 0.7.0.
- Testes de `auth/policy` e `events/policy`.

## 5. Arquitetura e Fluxo

- CI executa segredo scan, typecheck, lint, testes e build.
- Produção deve aplicar migrations antes do deploy da app e do worker, configurar segredos nos painéis Vercel/Coolify e validar `/api/health`.
- Backups do PostgreSQL via Coolify/pg_dump; restauro testado em base temporária.
- Monitorização via logs JSON do worker, consultas SQL em `docs/NOTIFICATIONS.md` e health check.

## 6. Base de Dados e Migrations

- Nenhuma migration nova nesta fase; migrations 0000 a 0006 aplicadas localmente.

## 7. Regras de Negócio

- Nenhuma regra nova; regras existentes cobertas por testes de política.

## 8. Segurança e Permissões

- Segredos são apenas placeholders em `.env.example`; `.env*` ignorados exceto `.env.example`.
- `check:secrets` falha se encontrar chaves privadas, segredos preenchidos em ficheiros versionados ou passwords de BD hardcoded.
- Cabeçalhos HTTP defensivos aplicados globalmente.
- Revisão de autorização: admin-only em eventos/convites/links públicos; setlist valida permissão contextual; páginas públicas só leem DTOs sanitizados; notificações exigem sessão e propriedade.
- `pnpm audit --audit-level high`: sem vulnerabilidades high/critical; 1 moderada em dependência transitiva registada para acompanhamento.

## 9. Dependências

- Nenhuma dependência nova de produção nesta fase.

## 10. Variáveis de Ambiente

- Conjunto completo em `.env.example`: app, BD, Better Auth, Google, Brevo, VAPID, worker.

## 11. Testes

- `pnpm check:secrets`
- `pnpm typecheck`, `pnpm lint`, `pnpm test` (43 testes), `pnpm build`
- `pnpm audit --audit-level high`

## 12. Resultados

- Todos os comandos passaram; sem em/en dashes.

## 13. Decisões Técnicas

- Verificação de segredos baseada em `git ls-files` para evitar falsos positivos com `.env.local` e pastas ignoradas.
- Cabeçalhos de segurança configurados em `next.config.ts` para todas as rotas.
- Backups e restauração mantidos como procedimento operacional Coolify/PostgreSQL, documentado com comandos reproduzíveis.

## 14. Limitações Conhecidas

- Testes manuais em Android e iPhone reais e validação de Web Push com aplicação fechada continuam pendentes de dispositivo físico.
- Deploy real na Vercel/Coolify, backups automáticos e alertas externos permanecem tarefas operacionais do ambiente de produção.
- Sem rate limiting dedicado em rotas públicas.

## 15. Pendências

- Executar checklist de produção em `docs/DEPLOYMENT.md`.
- Testar notificações em dispositivos reais e confirmar receção em segundo plano.
- Confirmar restauro de backup numa base temporária antes do go-live.

## 16. Próxima Fase e Dependências

- **Fase 8 (Funcionalidades avançadas)** depende da validação da Fase 7 em produção/dispositivos reais.
