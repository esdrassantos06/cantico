# Fase 5: PWA e Notificações

## 1. Objetivo da Fase

Permitir instalar a PWA em Android/iPhone e receber notificações push persistentes quando a escala é publicada e nos lembretes de 24 horas e do próprio dia.

## 2. O que foi efetivamente implementado

- Service Worker com eventos `push` e `notificationclick` e registo ativo em desenvolvimento e produção.
- Inscrições push por dispositivo, remoção e revogação.
- Página `/notificacoes` com deteção de plataforma, navegador, standalone, suporte push e permissão, usando `navigator.userAgentData.platform` com fallback para `navigator.platform`.
- Tutorial passo a passo adaptado a Android, iPhone e desktop, com avanço entre passos e conclusão.
- Ativação explícita de notificações; no iPhone só em modo standalone com iOS 16.4+.
- Agendamentos persistentes `notification_job` para publicação, lembrete 24h e lembrete no dia.
- Worker independente com lotes, `FOR UPDATE SKIP LOCKED`, recuperação de jobs presos, idempotência, tentativas limitadas, backoff, validação de destinatário e revogação de inscrições inválidas.
- Logs de envio em `notification_log` e revogação da inscrição do dispositivo no logout.

## 3. Ficheiros Criados e Responsabilidades

- `src/lib/notifications/policy.ts`: instantes no fuso, lembretes, chaves de idempotência, backoff.
- `src/lib/notifications/service.ts`: sincronização de jobs ao finalizar/editar evento ou equipa.
- `src/lib/notifications/queries.ts`: inscrições ativas do utilizador.
- `src/app/notificacoes/actions.ts`: registar, revogar por endpoint e remover inscrição.
- `src/components/notifications/notifications-client.tsx`: deteção, tutorial e ativação/remoção no cliente.
- `src/lib/auth/sign-out-client.ts`: logout com limpeza da inscrição atual.
- `worker/src/index.ts`, `worker/src/notifications.ts`: processamento e mensagens.
- `public/sw.js`: push e clique em notificações.

## 4. Ficheiros Alterados

- `src/lib/db/schema.ts` e `drizzle/0005_perfect_annihilus.sql`: `push_subscription`, `notification_job`, `notification_log`.
- `src/app/eventos/actions.ts`: sincronização de notificações após mudanças de estado, data/hora e equipa.
- `src/app/notificacoes/page.tsx`: página real com dados do servidor.
- `src/components/pwa/sw-register.tsx`, `src/components/layout/user-menu.tsx`, `src/components/auth/sign-out-button.tsx`.
- `package.json`, `worker/package.json`: `web-push` e versão 0.5.0.

## 5. Arquitetura e Fluxo

- Admin finaliza evento -> `syncEventNotifications` cria jobs na mesma operação.
- Cron do Coolify executa o worker a cada minuto -> reclama jobs com `FOR UPDATE SKIP LOCKED` -> valida evento e membro -> envia por todas as inscrições ativas -> atualiza estado e logs.
- Alterações de data/hora cancelam lembretes pendentes antigos e criam novos com o novo instante; remoção de membro cancela os seus pendentes; rascunho cancela pendentes.
- Cliente regista a inscrição via Server Action autenticada; chaves VAPID privadas só existem no servidor/worker.

## 6. Base de Dados e Migrations

- `push_subscription`: inscrições por dispositivo, endpoint único, `revoked_at`.
- `notification_job`: agendamentos com `idempotency_key` única, estado, tentativas, `next_attempt_at`, `locked_at`, `sent_at`, `error_message`.
- `notification_log`: histórico de envios por subscrição.
- `drizzle/0005_perfect_annihilus.sql`: migration aditiva aplicada localmente.

## 7. Regras de Negócio

- Só membros escalados recebem; jobs de membros removidos ou eventos não finalizados são cancelados antes do envio.
- Publicação dispara uma única vez por evento e membro.
- Lembretes recalculados quando data/hora mudam; nunca copiados em duplicação de eventos.
- Eventos sem hora usam `DEFAULT_EVENT_TIME`; todos os instantes usam `APP_TIMEZONE` (Europe/Lisbon inicial).
- Envio confirmado pelo serviço push é registado; não garante apresentação pelo sistema operativo.

## 8. Segurança e Permissões

- Endpoints de inscrição e remoção exigem sessão e verificam propriedade.
- Chaves privadas VAPID nunca chegam ao cliente.
- No iPhone não é pedida permissão fora do modo standalone.
- Logout revoga a inscrição do dispositivo atual.
- Logs do worker redigem segredos e não guardam endpoints/chaves em `error_message`.

## 9. Dependências

- `web-push` (cliente Node para Web Push/VAPID) e `@types/web-push`.
- Justificação: biblioteca mantida e amplamente usada para Web Push no servidor; o browser usa APIs nativas (Service Worker, PushManager, Notifications).

## 10. Variáveis de Ambiente

- `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`.
- `APP_TIMEZONE`, `DEFAULT_EVENT_TIME`, `WORKER_BATCH_SIZE`, `WORKER_MAX_ATTEMPTS`, `WORKER_LOG_LEVEL`.

## 11. Testes

- `src/lib/notifications/policy.test.ts`: fusos de verão/inverno, hora padrão, lembretes, chaves e backoff.
- `worker/src/notifications.test.ts`: mensagens dos três tipos e revogação 404/410.
- `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build`.

## 12. Resultados

- 10 ficheiros de teste, 35 testes a passar; typecheck, lint e build sem erros.

## 13. Decisões Técnicas

- Agendamentos persistidos em PostgreSQL; sem timers em memória.
- Publicação única por chave de idempotência; lembretes por chave com instante do evento para permitir reagendamento.
- Envio parcial com sucesso marca o job como `sent` para evitar duplicados nos dispositivos já notificados.
- Sem cache offline no Service Worker para evitar dados privados em cache local.

## 14. Limitações Conhecidas

- Testes em dispositivos Android/iPhone reais ainda são manuais.
- Alertas externos de monitorização não foram configurados; logs JSON e consultas SQL documentadas em `docs/NOTIFICATIONS.md`.
- A entrega ao sistema operativo não é garantida após confirmação do serviço push.

## 15. Pendências

- Fase 6: links públicos e páginas públicas de músicas.
- Fase 7: testes de integração/dispositivos reais, auditoria e produção.

## 16. Próxima Fase e Dependências

- **Fase 6 (Compartilhamento público)** depende de tokens seguros, revogação imediata e isolamento de dados privados.
