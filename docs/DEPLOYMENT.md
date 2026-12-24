# Deploy

## Aplicação Web (Vercel)

1. Importar o repositório no painel da Vercel.
2. Definir as variáveis de ambiente de produção conforme `.env.example` (incluindo `DATABASE_URL` com SSL e `DATABASE_SSL=true`).
3. Confirmar `Build Command: pnpm build` e `Install Command: pnpm install`.

## PostgreSQL e Worker (Coolify na VPS)

1. Provisionar serviço PostgreSQL no Coolify sem expor a porta publicamente.
2. Aplicar migrations antes de subir a versão correspondente da aplicação:
   ```bash
   DATABASE_URL="..." pnpm db:migrate
   ```
3. Criar serviço para `worker/Dockerfile` no Coolify com `DATABASE_URL`, `DATABASE_SSL`, `APP_TIMEZONE`, `WORKER_BATCH_SIZE`, `WORKER_MAX_ATTEMPTS`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` e `VAPID_SUBJECT`.
4. Configurar o Scheduled Task (Cron) no Coolify com frequência `* * * * *` apontando para o comando `npx tsx src/index.ts` do container do worker.

## Verificação Pós-Deploy

- Consultar `GET /api/health` e confirmar `{ "status": "ok", "database": "connected" }`.
- Verificar os logs estruturados do worker no Coolify sem exposição de segredos.
