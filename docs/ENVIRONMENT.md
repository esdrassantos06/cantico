# Variáveis de Ambiente

Todas as variáveis são validadas no servidor via `src/lib/env.ts` com Zod. Consulte `.env.example` para a lista completa de chaves sem valores reais.

| Variável | Obrigatória | Padrão | Descrição |
|---|---|---|---|
| `NODE_ENV` | Não | `development` | Ambiente de execução (`development`, `test`, `production`) |
| `NEXT_PUBLIC_APP_URL` | Não | `http://localhost:3000` | URL pública da aplicação |
| `NEXT_PUBLIC_APP_NAME` | Não | `Louvor` | Nome exibido na aplicação |
| `APP_TIMEZONE` | Não | `Europe/Lisbon` | Fuso horário da instalação |
| `DEFAULT_EVENT_TIME` | Não | `10:00` | Horário padrão (`HH:MM`) para eventos sem hora |
| `DATABASE_URL` | Sim (runtime) | — | Connection string PostgreSQL |
| `DATABASE_SSL` | Não | `false` | Ativa SSL estrito (`rejectUnauthorized: true`) |
| `WORKER_BATCH_SIZE` | Não | `50` | Lote máximo por execução do worker (1–200) |
| `WORKER_MAX_ATTEMPTS` | Não | `5` | Tentativas máximas por notificação |
| `WORKER_LOG_LEVEL` | Não | `info` | Nível de log do worker |

As variáveis de autenticação (`BETTER_AUTH_*`, `GOOGLE_*`, `RESEND_*`) e Web Push (`NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_*`) já estão reservadas no `.env.example` e serão ativadas nas Fases 2 e 5.
