# Segurança

## Princípios Aplicados desde a Fase 1

1. **Segredos fora do código-fonte**: Apenas `.env.example` sem valores reais é versionado. `.gitignore` bloqueia arquivos `.env*`.
2. **Validação estrita no servidor**: `src/lib/env.ts` valida variáveis críticas com Zod, distinguindo `serverEnvSchema` e `publicEnvSchema`.
3. **Banco de dados protegido**:
   - Queries parametrizadas via Drizzle ORM.
   - Suporte a SSL estrito (`DATABASE_SSL=true` -> `rejectUnauthorized: true`).
   - `docker-compose.yml` local vincula a porta apenas em `127.0.0.1:5432`.
   - Em produção, o PostgreSQL não tem porta pública exposta.
4. **Worker isolado**: `worker/Dockerfile` usa utilizador não-root (`worker`), não expõe portas e redige automaticamente chaves sensíveis (`password`, `secret`, `token`, `database_url`, `vapid_private_key`, etc.) em `worker/src/logger.ts`.
5. **Isolamento de cache**: Dados sensíveis (sessões, permissões, preferências, rascunhos, inscrições push) estão explicitamente proibidos de entrar em cache compartilhado (`NON_CACHEABLE_DOMAINS` em `src/lib/cache/tags.ts`).
6. **Health check seguro**: `GET /api/health` devolve apenas estado agregado (`ok`/`degraded`/`error`), nunca connection strings ou stack traces.
