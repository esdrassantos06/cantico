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

## Eventos e Setlist (Fase 4)

1. **Autorização no servidor**: todas as mutações de eventos, equipe e setlist verificam sessão e papel; dados administrativos exigem `requireAdmin`; setlist exige administrador ou `event_minister.is_minister`.
2. **Integridade concorrente**: alterações do setlist usam transação com bloqueio `FOR UPDATE` do evento e índices únicos por `(event_id, slot)`.
3. **Snapshots históricos**: `event_song` guarda os dados usados no evento; alterações futuras no repertório não alteram eventos realizados.
4. **Dados privados**: eventos, escalas, atribuições e preferências não entram em cache partilhado.
5. **Sem permissão implícita**: tags de instrumentos do perfil nunca concedem permissão de ministro.

## Autenticação e Permissões (Fase 2)

1. **Sem cadastro público**: `emailAndPassword.disableSignUp = true`; contas só entram por convite válido de administrador.
2. **OAuth restrito**: login Google só cria utilizador se existir convite pendente para o email ou conta já existente.
3. **Convites de uso único**: token aleatório de 32 bytes, expiração de 7 dias e consumo atómico na criação da conta.
4. **Sessões**: cookie httpOnly gerido pelo Better Auth, com 90 dias de validade e renovação a cada 30 dias.
5. **Autorização no servidor**: `requireUser`/`requireAdmin` são chamados em páginas e Server Actions; o proxy apenas faz verificação otimista do cookie.
