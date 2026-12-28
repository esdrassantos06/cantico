# Infraestrutura

## Separação de Serviços

- **Vercel**: Hospeda a aplicação web Next.js. O build de produção corre `pnpm build`, que aplica migrations pendentes (`drizzle-kit migrate`) antes do `next build`. Não executa timers em memória nem tarefas críticas em background.
- **VPS com Coolify**:
  - **PostgreSQL**: Container dedicado, porta `5432` fechada para a internet pública; acesso restrito via rede interna/túnel seguro ou IP autorizado com SSL.
  - **Garage S3-compatible**: Container dedicado para logo/favicon da organização, com bucket `default`, URLs públicas em subdomínios próprios (S3 API, web console e admin API) e acesso da Vercel por `S3_*`. A aplicação serve os objetos por `/api/media/[...key]`, validando o tipo, 1 MB e dimensões no upload.
  - **Redis de Rate Limiting**: Container `redis:7-alpine` sem persistência, com autenticação, TLS nativo, `maxmemory` definido e política `volatile-ttl` ou `allkeys-lru`. Guarda apenas contadores temporários; a porta pública é encaminhada pelo Coolify para a porta TLS e aberta no firewall do fornecedor.
  - **Worker de Notificações (`worker/`)**: Container separado construído a partir de `worker/Dockerfile`, sem `EXPOSE`, executado como utilizador não-root `worker`. Inclui a limpeza de retenção no fim de cada tick.
  - **Cron Jobs no Coolify**: Executa o comando do worker a cada minuto (`* * * * *`). GitHub Actions **não** é usado para agendamentos.
- **GitHub Actions**: Exclusivo para CI (audit de dependências, typecheck, lint, segredos, testes, cobertura, drift de Drizzle, migrations, integração, build, E2E e axe).

## Backups e Recuperação

- Configurar backups automáticos diários do PostgreSQL no Coolify (retenção mínima recomendada: 14 dias, com cópia externa encriptada).
- Testar periodicamente o restauro de um dump num banco temporário antes de considerar o procedimento operacional.
- Monitorização recomendada: health check `/api/health`, logs JSON do worker no Coolify e consultas de `notification_job`/`notification_log` documentadas em `docs/NOTIFICATIONS.md`.
