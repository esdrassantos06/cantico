# Variáveis de Ambiente

Todas as variáveis são validadas no servidor via `src/lib/env.ts` com Zod. Consulte `.env.example` para a lista completa de chaves sem valores reais.

| Variável                           | Obrigatória                     | Padrão                                | Descrição                                                                                                                                        |
| ---------------------------------- | ------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `NODE_ENV`                         | Não                             | `development`                         | Ambiente de execução (`development`, `test`, `production`)                                                                                       |
| `NEXT_PUBLIC_APP_URL`              | Não                             | `http://localhost:3000`               | URL pública da aplicação                                                                                                                         |
| `NEXT_PUBLIC_APP_NAME`             | Não                             | `Cântico`                             | Nome exibido na aplicação                                                                                                                        |
| `APP_TIMEZONE`                     | Não                             | `Europe/Lisbon`                       | Fuso horário da instalação                                                                                                                       |
| `DEFAULT_EVENT_TIME`               | Não                             | `10:00`                               | Horário padrão (`HH:MM`) de fallback para eventos sem hora e para lembretes; cada organização pode definir outro valor em `/admin/configuracoes` |
| `AUDIT_RETENTION_DAYS`             | Não                             | `365`                                 | Dias de retenção de `audit_log` (1 a 3650)                                                                                                       |
| `NOTIFICATION_RETENTION_DAYS`      | Não                             | `90`                                  | Dias de retenção de `notification_log` e jobs terminais (1 a 3650)                                                                               |
| `PRIVACY_CONTACT_EMAIL`            | Não                             | -                                     | Email do responsável mostrado em `/privacidade`                                                                                                  |
| `REDIS_URL`                        | Não                             | -                                     | URL `rediss://` do Redis de rate limiting; sem ela usa-se o fallback em memória                                                                  |
| `REDIS_TLS_CA`                     | Não                             | -                                     | CA do Redis em PEM ou base64 para validar o certificado TLS                                                                                      |
| `REDIS_KEY_PREFIX`                 | Não                             | `cantico:rate-limit`                  | Prefixo das chaves de rate limit no Redis                                                                                                        |
| `BREVO_API_URL`                    | Não                             | `https://api.brevo.com/v3/smtp/email` | Endpoint do Brevo; em produção só pode ser alterado com `BREVO_API_URL_ALLOW_OVERRIDE=true`                                                      |
| `BREVO_API_URL_ALLOW_OVERRIDE`     | Não                             | `false`                               | Autoriza URL alternativa do Brevo em produção (apenas testes controlados)                                                                        |
| `DATABASE_URL`                     | Sim (runtime e build na Vercel) | -                                     | Connection string PostgreSQL                                                                                                                     |
| `DATABASE_SSL`                     | Não                             | `false`                               | Ativa SSL estrito (`rejectUnauthorized: true`)                                                                                                   |
| `DATABASE_SSL_CA`                  | Não                             | -                                     | CA privada em PEM (base64) para validar certificados de BD próprios, como o Coolify                                                              |
| `DATABASE_SSL_REJECT_UNAUTHORIZED` | Não                             | `true`                                | Define se o certificado do servidor é validado em ligações SSL                                                                                   |

No ambiente de deploy (Vercel, VPS própria ou outro), `DATABASE_URL`, `DATABASE_SSL`, `DATABASE_SSL_CA` e `DATABASE_SSL_REJECT_UNAUTHORIZED` têm de estar disponíveis também no build, porque `pnpm build` aplica migrations antes do `next build`.
| `WORKER_BATCH_SIZE` | Não | `50` | Lote máximo por execução do worker (1 a 200) |
| `WORKER_MAX_ATTEMPTS` | Não | `5` | Tentativas máximas por notificação |
| `WORKER_LOG_LEVEL` | Não | `info` | Nível de log do worker |

Na Fase 2, `BETTER_AUTH_SECRET` (mínimo 32 caracteres) e `BETTER_AUTH_URL` tornam-se necessárias em runtime para autenticação. `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` ativam o login Google quando definidas. `BREVO_API_KEY` e `EMAIL_FROM` são usadas para enviar convites: o plano gratuito do Brevo permite 300 emails/dia e basta verificar um email remetente no painel (sem domínio próprio). Na Fase 5, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` e `VAPID_SUBJECT` ativam o Web Push (gerar com `npx web-push generate-vapid-keys`); o worker lê-as juntamente com `WORKER_BATCH_SIZE`, `WORKER_MAX_ATTEMPTS` e `WORKER_LOG_LEVEL`.

Na Fase 8, a importação de músicas únicas ou playlists usa opcionalmente `YOUTUBE_API_KEY` (YouTube Data API v3: `playlistItems.list` para playlists públicas/não listadas e `videos.list` para vídeos únicos, incluindo links `youtu.be`; vídeos `/shorts` não são importáveis) e `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET` e `SPOTIFY_MARKET` (Web API `/playlists/{id}/items` e `/tracks/{id}`, playlists e faixas públicas, com `track.artists`; aceita links com prefixo `/intl-xx/`). Para YouTube, o artista é lido do metadata público do YouTube Music por vídeo; em vídeos UGC de canais de terceiros, procura-se o artista correspondente no catálogo do YouTube Music pelo título, com fallback para o nome do canal; sem estas chaves, usar o modo manual de colar lista.

O rate limiting usa Redis quando `REDIS_URL` está definida. A ligação valida sempre o certificado TLS (`rejectUnauthorized: true`), tem timeout curto de ligação e de comando e usa `enableOfflineQueue: false`. Em erro ou timeout, o limitador cai para o contador em memória e regista um log sem chaves sensíveis. O Redis guarda apenas contadores temporários, nunca sessões nem dados de longa duração.

O worker usa `NOTIFICATION_RETENTION_DAYS` e `AUDIT_RETENTION_DAYS` para limpar, no fim de cada tick, jobs em estados terminais, `notification_log` e `audit_log` antigos. Jobs `pending` ou `processing` nunca são apagados.

O script de bootstrap `pnpm auth:create-admin` lê `ADMIN_EMAIL`, `ADMIN_PASSWORD` e `ADMIN_NAME` (opcional). Os testes E2E usam `BREVO_API_URL` para um servidor local de captura de email e `BETTER_AUTH_URL` para a origem da app de teste.

### Armazenamento de imagens (Bloco M)

| Variável               | Obrigatória | Descrição                                                                                  |
| ---------------------- | ----------- | ------------------------------------------------------------------------------------------ |
| `S3_ENDPOINT`          | Não         | URL S3-compatible (ex.: `https://cantico-garage-object-storage-media.portfolioesdras.com`) |
| `S3_REGION`            | Não         | Região S3 (Garage usa `garage`; padrão `garage`)                                           |
| `S3_ACCESS_KEY_ID`     | Não         | Access key S3-compatible                                                                   |
| `S3_SECRET_ACCESS_KEY` | Não         | Secret key S3-compatible                                                                   |
| `S3_BUCKET`            | Não         | Nome do bucket (`default` no Garage)                                                       |

O upload das logos e do favicon em `/admin/configuracoes` só fica ativo quando estas variáveis estão definidas. As imagens são validadas no servidor: máximo 1 MB, cada logo entre 32 x 32 e 4096 x 2048 px com proporção até 20:1 e favicon quadrado entre 16 e 1024 px. O `REDIS_URL` deve usar `rediss://` (TLS), com `REDIS_TLS_CA` quando o certificado for privado. Em produção, o PostgreSQL usa `DATABASE_SSL=true` e `DATABASE_SSL_CA` com o CA do Coolify.
