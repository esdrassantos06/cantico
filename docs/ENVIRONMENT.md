# Variáveis de Ambiente

Todas as variáveis são validadas no servidor via `src/lib/env.ts` com Zod. Consulte `.env.example` para a lista completa de chaves sem valores reais.

| Variável | Obrigatória | Padrão | Descrição |
|---|---|---|---|
| `NODE_ENV` | Não | `development` | Ambiente de execução (`development`, `test`, `production`) |
| `NEXT_PUBLIC_APP_URL` | Não | `http://localhost:3000` | URL pública da aplicação |
| `NEXT_PUBLIC_APP_NAME` | Não | `Cântico` | Nome exibido na aplicação |
| `APP_TIMEZONE` | Não | `Europe/Lisbon` | Fuso horário da instalação |
| `DEFAULT_EVENT_TIME` | Não | `10:00` | Horário padrão (`HH:MM`) para eventos sem hora |
| `DATABASE_URL` | Sim (runtime e build na Vercel) | - | Connection string PostgreSQL |
| `DATABASE_SSL` | Não | `false` | Ativa SSL estrito (`rejectUnauthorized: true`) |
| `DATABASE_SSL_CA` | Não | - | CA privada em PEM (base64) para validar certificados de BD próprios, como o Coolify |
| `DATABASE_SSL_REJECT_UNAUTHORIZED` | Não | `true` | Define se o certificado do servidor é validado em conexões SSL |

Na Vercel, `DATABASE_URL`, `DATABASE_SSL`, `DATABASE_SSL_CA` e `DATABASE_SSL_REJECT_UNAUTHORIZED` têm de estar disponíveis também no ambiente de build, porque `pnpm build` aplica migrations antes do `next build`.
| `WORKER_BATCH_SIZE` | Não | `50` | Lote máximo por execução do worker (1 a 200) |
| `WORKER_MAX_ATTEMPTS` | Não | `5` | Tentativas máximas por notificação |
| `WORKER_LOG_LEVEL` | Não | `info` | Nível de log do worker |

Na Fase 2, `BETTER_AUTH_SECRET` (mínimo 32 caracteres) e `BETTER_AUTH_URL` tornam-se necessárias em runtime para autenticação. `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` ativam o login Google quando definidas. `BREVO_API_KEY` e `EMAIL_FROM` são usadas para enviar convites: o plano gratuito do Brevo permite 300 emails/dia e basta verificar um email remetente no painel (sem domínio próprio). Na Fase 5, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` e `VAPID_SUBJECT` ativam o Web Push (gerar com `npx web-push generate-vapid-keys`); o worker lê-as juntamente com `WORKER_BATCH_SIZE`, `WORKER_MAX_ATTEMPTS` e `WORKER_LOG_LEVEL`.

Na Fase 8, a importação de músicas únicas ou playlists usa opcionalmente `YOUTUBE_API_KEY` (YouTube Data API v3: `playlistItems.list` para playlists públicas/não listadas e `videos.list` para vídeos únicos, incluindo links `youtu.be`; vídeos `/shorts` não são importáveis) e `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET` e `SPOTIFY_MARKET` (Web API `/playlists/{id}/items` e `/tracks/{id}`, playlists e faixas públicas, com `track.artists`; aceita links com prefixo `/intl-xx/`). Para YouTube, o artista é lido do metadata público do YouTube Music por vídeo; em vídeos UGC de canais de terceiros, procura-se o artista correspondente no catálogo do YouTube Music pelo título, com fallback para o nome do canal; sem estas chaves, usar o modo manual de colar lista.

O script de bootstrap `pnpm auth:create-admin` lê `ADMIN_EMAIL`, `ADMIN_PASSWORD` e `ADMIN_NAME` (opcional).
