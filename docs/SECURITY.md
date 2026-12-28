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

## Revisão de Produção (Fase 7)

1. **Segredos**: `pnpm check:secrets` falha se encontrar chaves privadas, VAPID/Better Auth/Brevo/Google preenchidos ou passwords de BD hardcoded em ficheiros versionados; CI executa o scan.
2. **Cabeçalhos HTTP**: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy` restritiva e `poweredByHeader: false`.
3. **Dependências**: `pnpm audit --audit-level high` sem high/critical; 1 moderada em dependência transitiva para acompanhar.
4. **Permissões**: operações administrativas, setlist contextual, páginas públicas sanitizadas e notificações por proprietário revistas.
5. **Rate limiting**: `src/lib/security/rate-limit.ts` aplica limites em memória a mutações no `proxy` e o Better Auth limita login, login social, reset de senha e logout. Em serverless cada instância tem contadores próprios, por isso é uma defesa local contra abuso simples e não um limite distribuído.
6. **Limitações**: testes em dispositivos reais e procedimentos operacionais de backup/alertas continuam pendentes.

## Compartilhamento Público (Fase 6)

1. **Tokens seguros**: 32 bytes aleatórios em base64url; nunca IDs sequenciais.
2. **Revogação imediata**: o pedido público valida `revoked_at` e o estado `finalized`; sem cache partilhado.
3. **Dados mínimos**: DTO público não inclui emails, credenciais, preferências ou inscrições push.
4. **Administração**: criar/rotar/revogar links exige `requireAdmin`.
5. **Superfície pública**: o `proxy` apenas liberta `/partilhar/*` além de login/convite/health.

## Notificações (Fase 5)

1. **Inscrições por utilizador**: operações de inscrição/remoção exigem sessão e verificam o proprietário; endpoints não são expostos publicamente.
2. **Chaves VAPID**: a chave privada existe apenas no servidor/worker e nunca é enviada ao cliente.
3. **Autorização antes do envio**: o worker confirma que o evento está finalizado e que o destinatário continua escalado; casos contrários cancelam o job.
4. **Logs e histórico**: logs do worker redigem segredos; `notification_log` guarda estado e mensagem genérica sem endpoints/chaves.
5. **Inscrições inválidas**: respostas 404/410 do serviço push revocam automaticamente a inscrição.
6. **Logout**: a inscrição push do dispositivo atual é revogada antes de terminar sessão.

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
6. **Recuperação de senha**: apenas administradores enviam o email, o endpoint público de pedido está desativado, o token expira em 1 hora, é de uso único e o reset revoga todas as sessões do utilizador.
