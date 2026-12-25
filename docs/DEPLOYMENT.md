# Deploy

## Aplicação Web (Vercel)

1. Importar o repositório no painel da Vercel.
2. Definir as variáveis de ambiente de produção conforme `.env.example` (incluindo `DATABASE_URL` com SSL, `DATABASE_SSL=true` e, se a BD usar CA privada do Coolify, `DATABASE_SSL_CA` com o certificado CA em base64; em alternativa temporária com CA privada, `DATABASE_SSL_REJECT_UNAUTHORIZED=false`).
3. Confirmar `Build Command: pnpm build` e `Install Command: pnpm install`. O script `build` aplica as migrations pendentes com `drizzle-kit migrate` antes de executar `next build`; na Vercel só corre em produção porque o `ignoreCommand` em `vercel.json` ignora os restantes ambientes. A `DATABASE_URL` de produção (com `DATABASE_SSL` e, se aplicável, `DATABASE_SSL_CA`) tem de estar disponível no ambiente de build da Vercel.

## PostgreSQL e Worker (Coolify na VPS)

1. Provisionar serviço PostgreSQL no Coolify sem expor a porta publicamente.
2. Em produção, as migrations são aplicadas automaticamente pelo build da Vercel. Para aplicar manualmente (por exemplo, antes de subir o worker ou em recuperação):
   ```bash
   DATABASE_URL="..." pnpm db:migrate
   ```
3. Criar serviço para `worker/Dockerfile` no Coolify com `DATABASE_URL`, `DATABASE_SSL`, `DATABASE_SSL_CA` (quando aplicável), `APP_TIMEZONE`, `WORKER_BATCH_SIZE`, `WORKER_MAX_ATTEMPTS`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` e `VAPID_SUBJECT`. O contentor fica ativo à espera de execuções agendadas.
4. Configurar o Scheduled Task (Cron) no Coolify com frequência `* * * * *` apontando para o comando `npx tsx src/index.ts` do container do worker. Cada execução faz um tick e termina.

## Verificação Pós-Deploy

- Consultar `GET /api/health` e confirmar `{ "status": "ok", "database": "connected" }`.
- Verificar os logs estruturados do worker no Coolify sem exposição de segredos.

## Checklist de Produção (Fase 7)

1. Configurar todas as variáveis de `.env.example` na Vercel e no Coolify, incluindo VAPID (worker) e Brevo.
2. Confirmar que o build de produção da Vercel aplicou as migrations (ou aplicar manualmente com `DATABASE_URL=... pnpm db:migrate`) antes de publicar o worker.
3. Confirmar HTTPS e cabeçalhos de segurança ativos.
4. Executar `pnpm check:secrets`, `pnpm audit --audit-level high`, `pnpm typecheck`, `pnpm lint`, `pnpm test` e `pnpm build` no CI.
5. Publicar app na Vercel e worker/PostgreSQL no Coolify com Cron `* * * * *`.
6. Smoke test: `/api/health`, login admin, criar evento, finalizar, gerar link público, revogar, ativar notificações num dispositivo real e receber lembrete de teste.
7. Testar notificações em Android e iPhone reais, incluindo app fechada/segundo plano (limitação da plataforma documentada).

## Backups e Recuperação

- Configurar backup automático diário do PostgreSQL no Coolify (retenção mínima 14 dias, cópia externa encriptada).
- Exemplo manual de dump:
```bash
docker exec louvor-postgres-dev pg_dump -U cantico -d cantico_dev | gzip > backup-$(date +%F).sql.gz
```
- Teste de restauro numa base temporária (nunca sobre a produção):
```bash
createdb -h 127.0.0.1 -U cantico louvor_restore_test
gunzip -c backup-YYYY-MM-DD.sql.gz | psql -h 127.0.0.1 -U cantico -d louvor_restore_test
```
- Verificar contagens de tabelas principais e depois remover a base temporária conforme política operacional.

## Monitorização

- `/api/health` para disponibilidade da app e PostgreSQL.
- Logs JSON do container do worker no Coolify (tick, processados, enviados, saltados, falhados, pendentes restantes).
- Consultas SQL de monitorização de notificações em `docs/NOTIFICATIONS.md`.
- Alertas externos recomendados para worker sem execuções, notificações pendentes atrasadas e falhas persistentes.
