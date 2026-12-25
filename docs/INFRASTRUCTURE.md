# Infraestrutura

## Separação de Serviços

- **Vercel**: Hospeda a aplicação web Next.js. O build de produção corre `pnpm build`, que aplica migrations pendentes (`drizzle-kit migrate`) antes do `next build`. Não executa timers em memória nem tarefas críticas em background.
- **VPS com Coolify**:
  - **PostgreSQL**: Container dedicado, porta `5432` fechada para a internet pública; acesso restrito via rede interna/túnel seguro ou IP autorizado com SSL.
  - **Worker de Notificações (`worker/`)**: Container separado construído a partir de `worker/Dockerfile`, sem `EXPOSE`, executado como utilizador não-root `worker`.
  - **Cron Jobs no Coolify**: Executa o comando do worker a cada minuto (`* * * * *`). GitHub Actions **não** é usado para agendamentos.
- **GitHub Actions**: Exclusivo para CI (typecheck, lint, testes unitários e build).

## Backups e Recuperação

- Configurar backups automáticos diários do PostgreSQL no Coolify (retenção mínima recomendada: 14 dias, com cópia externa encriptada).
- Testar periodicamente o restauro de um dump num banco temporário antes de considerar o procedimento operacional.
- Monitorização recomendada: health check `/api/health`, logs JSON do worker no Coolify e consultas de `notification_job`/`notification_log` documentadas em `docs/NOTIFICATIONS.md`.
