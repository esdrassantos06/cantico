# Segurança

## Princípios Aplicados desde a Fase 1

1. **Segredos fora do código-fonte**: Apenas `.env.example` sem valores reais é versionado. `.gitignore` bloqueia ficheiros `.env*`.
2. **Validação estrita no servidor**: `src/lib/env.ts` valida variáveis críticas com Zod, distinguindo `serverEnvSchema` e `publicEnvSchema`.
3. **Banco de dados protegido**:
   - Queries parametrizadas via Drizzle ORM.
   - Suporte a SSL estrito (`DATABASE_SSL=true` -> `rejectUnauthorized: true`).
   - `docker-compose.yml` local vincula a porta apenas em `127.0.0.1:5432`.
   - Em produção, o PostgreSQL não tem porta pública exposta.
4. **Worker isolado**: `worker/Dockerfile` usa utilizador não-root (`worker`), não expõe portas e redige automaticamente chaves sensíveis (`password`, `secret`, `token`, `database_url`, `vapid_private_key`, etc.) em `worker/src/logger.ts`.
5. **Isolamento de cache**: Dados sensíveis (sessões, permissões, preferências, rascunhos, inscrições push) estão explicitamente proibidos de entrar em cache partilhado (`NON_CACHEABLE_DOMAINS` em `src/lib/cache/tags.ts`).
6. **Health check seguro**: `GET /api/health` devolve apenas estado agregado (`ok`/`degraded`/`error`), nunca connection strings ou stack traces.

## Revisão de Produção (Fase 7)

1. **Segredos**: `pnpm check:secrets` falha se encontrar chaves privadas, VAPID/Better Auth/Brevo/Google preenchidos ou passwords de BD hardcoded em ficheiros versionados; CI executa o scan.
2. **Cabeçalhos HTTP**: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` (e `no-referrer` em `/partilhar/*`), `X-Frame-Options: DENY`, `Permissions-Policy` restritiva, `poweredByHeader: false` e CSP estática sem nonce, compatível com `cacheComponents` e PPR. A CSP restringe scripts, estilos, imagens, ligações, frames de YouTube e Spotify, `worker-src 'self'`, `manifest-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'` e `frame-ancestors 'none'`. Em desenvolvimento permite `'unsafe-eval'` e WebSocket; em produção não. `Strict-Transport-Security: max-age=63072000; includeSubDomains` é enviado apenas em produção, sem preload.
3. **Dependências**: CI executa `pnpm audit --prod --audit-level=high` sem high/critical.
4. **Permissões**: operações administrativas, setlist contextual, páginas públicas sanitizadas e notificações por proprietário revistas. `/admin/auditoria` exige administrador.
5. **Rate limiting**: `src/lib/security/rate-limit.ts` usa um script Lua atómico no Redis (`INCR`, `PEXPIRE`, `PTTL`) para mutações no `proxy` e para o Better Auth através de `rateLimit.customStorage.consume`. O cliente em `src/lib/security/redis.ts` exige `rediss://`, valida sempre o certificado TLS, tem timeouts curtos, `enableOfflineQueue: false` e reconexão controlada. Em erro ou timeout há fallback para o contador em memória, sem deixar passar sem limite. As chaves são guardadas com prefixo e hash SHA-256, e os logs nunca incluem a chave original. O IP é lido de `x-vercel-forwarded-for`, depois `x-forwarded-for` e `x-real-ip`. `/api/auth` fica fora do limitador do proxy e usa o limite próprio do Better Auth.
6. **Tokens de partilha**: `event_share` guarda apenas `token_hash` SHA-256; a coluna `token` fica nullable e vazia. O token em claro só é devolvido uma vez na criação, e páginas recarregadas permitem apenas revogar ou gerar novo link. A migração foi dividida em duas fases: preencher o hash dos tokens existentes e só depois limpar a coluna antiga. QR e ICS são gerados localmente e nenhum token é enviado a serviços externos.
7. **Auditoria**: `audit_log` registra ações administrativas e de utilizadores após `requireAdmin`/`requireUser`, com sanitização de metadados. Nunca guarda tokens, palavras-passe, chaves, corpos de email ou dados de push. A retenção é configurável por `AUDIT_RETENTION_DAYS` (365 por omissão).
8. **Retenção e RGPD**: `notification_log` e jobs terminais são limpos pelo worker segundo `NOTIFICATION_RETENTION_DAYS` (90 por omissão); jobs `pending` e `processing` nunca são apagados. `/privacidade` descreve finalidades, dados (incluindo presença online, sugestões, identidade da organização e dados locais/offline), subcontratantes, prazos e contacto. `/perfil` exporta os dados do próprio membro em JSON (incluindo sugestões e última presença) sem chaves privadas. A anonimização administrativa exige confirmação explícita, remove sessões, contas, subscrições push e preferências, e mantém o ID para integridade do histórico e da auditoria.
9. **Armazenamento de imagens**: credenciais `S3_*` ficam apenas no servidor; o upload de logos e favicon exige admin, limita a 1 MB e valida tipo e dimensões (cada logo até 4096 x 2048 px e proporção 20:1, favicon quadrado até 1024 px). A rota `/api/media/[...key]` rejeita caminhos com `..` e serve objetos do bucket configurado com cache e `nosniff`.
10. **Dados locais**: tema, última aba e snapshots offline ficam no dispositivo; o logout e o botão de limpeza em `/perfil` removem IndexedDB e chaves locais associadas.
11. **Limitações**: testes em dispositivos reais e procedimentos operacionais de backup/alertas continuam pendentes. Em alojamentos sem allowlist de IPs para o Redis, como o plano Hobby da Vercel, a proteção passa por TLS, autenticação e firewall do fornecedor; a arquitetura não depende da Vercel e pode ser auto-hospedada.

## Multitenancy e Papéis (Bloco G)

1. **Isolamento por organização**: eventos, músicas, convites, auditoria e configurações pertencem a uma organização. As queries e ações usam o `organizationId` da organização ativa do utilizador e verificam a posse antes de mutar.
2. **Contexto ativo**: a organização ativa é escolhida entre as organizações principais onde o utilizador é membro, através de cookie `cantico_org`; o switcher só aparece quando existem várias.
3. **Papéis**: `admin`, `leader`, `minister` e `member` são definidos em `organization_member`. Admin só existe na organização principal; suborganizações não têm admin próprio. `admin master` é um papel global (`user.is_master_admin`) com acesso a todas as organizações principais e suborganizações e só pode ser atribuído por outro admin master. Líderes gerem convites e aprovações de setlist, mas não podem convidar administradores.
4. **Separação de funções**: membros, papéis e auditoria exigem `admin`; convites e aprovação de alterações ao setlist exigem `leader` ou `admin` (convites para administradores apenas por `admin`/`master`); eventos, repertório, partilha e importação exigem `leader` ou `admin`. O setlist permite edição contextual de ministro, sujeita a aprovação de líder/admin/master.
5. **Convites**: convites por email ficam associados à organização que os criou; aceitar adiciona a associação à organização. Contas existentes convidadas para outra organização recebem apenas a nova associação.
6. **Suborganizações**: servem para agrupar membros e áreas (Louvor, Diaconia, Kids, etc.) dentro da organização principal.

## Avatares e diretório de membros

1. **Configuração fechada**: o avatar é um conjunto fixo de opções validado no servidor e renderizado por componentes React; não aceita SVG, HTML, URLs nem texto livre do cliente.
2. **Escrita própria**: `updateAvatarAction` exige sessão, valida todas as chaves, aplica rate limit, faz upsert apenas do avatar do utilizador autenticado e regista auditoria.
3. **Leitura limitada ao ministério**: `/membros` e `/membros/[id]` consultam a associação à organização ativa; um perfil de outra organização devolve 404. As consultas selecionam apenas nome, papel, data de adesão, avatar e tags de instrumentos, nunca email.
4. **Exportação**: o avatar do próprio utilizador é incluído na exportação de dados pessoais em `/perfil`.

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

1. **Autorização no servidor**: todas as mutações de eventos, equipa e setlist verificam sessão e papel; dados administrativos exigem `requireAdmin`; setlist exige administrador ou `event_minister.is_minister`.
2. **Integridade concorrente**: alterações do setlist usam transação com bloqueio `FOR UPDATE` do evento e índices únicos por `(event_id, slot)`.
3. **Snapshots históricos**: `event_song` guarda os dados usados no evento; alterações futuras no repertório não alteram eventos realizados.
4. **Dados privados**: eventos, escalas, atribuições e preferências não entram em cache partilhado.
5. **Sem permissão implícita**: tags de instrumentos do perfil nunca concedem permissão de ministro.

## Autenticação e Permissões (Fase 2)

1. **Sem registo público**: `emailAndPassword.disableSignUp = true`; contas só entram por convite válido de administrador.
2. **OAuth restrito**: login Google só cria utilizador se existir convite pendente para o email ou conta já existente.
3. **Convites de uso único**: token aleatório de 32 bytes, expiração de 7 dias e consumo atómico na criação da conta.
4. **Sessões**: cookie httpOnly gerido pelo Better Auth, com 90 dias de validade e renovação a cada 30 dias.
5. **Autorização no servidor**: `requireUser`/`requireAdmin` são chamados em páginas e Server Actions; o proxy apenas faz verificação otimista do cookie.
6. **Recuperação de palavra-passe**: apenas administradores enviam o email, o endpoint público de pedido está desativado, o token expira em 1 hora, é de uso único e o reset revoga todas as sessões do utilizador.

## Convites por link (Bloco K)

- Tokens de convite por link têm 32 bytes aleatórios, são guardados apenas como hash SHA-256 e expiram ao fim de 1 hora.
- A criação é limitada por admin e o registo por IP; todas as ações administrativas (criar, revogar, aprovar, rejeitar) ficam em `audit_log`.
- Registos pendentes guardam apenas o hash da palavra-passe e são apagados na aprovação/rejeição.
