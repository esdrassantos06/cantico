# Notificações Web Push

## Visão geral

- Inscrições por dispositivo em `push_subscription` (endpoint, p256dh, auth, device_label, user_agent, revoked_at).
- Agendamentos persistidos em `notification_job` com chave de idempotência única.
- Histórico de envios em `notification_log`.
- Worker independente em `worker/` executado pelo Cron do Coolify a cada minuto.

## Momentos de envio

1. `event_published`: quando o administrador finaliza a escala pela primeira vez, para cada membro escalado. Título: "Nova escala publicada".
2. `reminder_24h`: 24 horas antes do instante do evento. Título: "Lembrete de escala".
3. `reminder_day`: no instante do evento. Título: "Hoje tem escala".
4. `event_updated`: após edição de um evento finalizado (nome, data, hora, músicas ou atribuições), para os membros atualmente escalados. Agrupado numa janela de 2 minutos, mantendo apenas o job mais recente por evento e utilizador.
5. `event_cancelled`: ao cancelar um evento finalizado, para cada membro atualmente escalado, com chave idempotente por evento e utilizador.
6. `member_unavailable`: quando um membro escalado marca indisponibilidade num evento publicado futuro, para administradores, líderes e admins master da organização (e masters globais). Título: "Membro indisponível", com o nome do membro e o evento.
7. `rehearsal_replaced`, `rehearsal_updated`, `rehearsal_cancelled` e `rehearsal_reminder_24h`: para os membros da organização, incluindo o lembrete um dia antes de ensaios extraordinários e das próximas ocorrências de ensaios fixos, com deep link `/ensaios`.
8. `member_available`: quando o membro volta a estar disponível, é substituído ou removido da equipa depois de indisponível, para os mesmos destinatários. Título: "Membro disponível novamente".

Instantes calculados em `src/lib/notifications/policy.ts` usando `APP_TIMEZONE` e `DEFAULT_EVENT_TIME` para eventos sem hora. Todos os payloads incluem deep link para `/eventos/[id]` e evitam dados pessoais desnecessários.

## Banner de lembretes da home

- O banner aparece enquanto o utilizador não tiver permissão concedida e inscrição push ativa.
- No telemóvel pede para instalar o app e ativar os avisos; no computador pede para ativar as notificações direto no navegador.
- A deteção usa o mesmo contexto de instalação do tour PWA (`src/lib/pwa/install-tutorial.ts`).

## Regras e ressincronização

- Ao finalizar: criar `event_published` uma única vez (chave `event_published:eventId:userId`) e lembretes com chave que inclui o instante do evento.
- Ao alterar um evento finalizado: criar `event_updated` para os membros atuais, agrupando edições seguidas numa janela de 2 minutos. Membros removidos não recebem dados do evento.
- Ao alterar data/hora: lembretes pendentes antigos são cancelados e criados novos com o novo instante.
- Ao cancelar um evento finalizado: marcar `cancelled`, cancelar jobs pendentes de lembretes e alterações e criar `event_cancelled` para os membros atualmente escalados. Um evento cancelado deixa de aparecer na partilha pública.
- Ao remover um membro da equipa: os jobs pendentes desse membro são cancelados.
- Ao voltar para rascunho: todos os jobs pendentes/falhados do evento são cancelados.
- Evento eliminado remove jobs e logs por cascata.
- Evento duplicado não copia jobs nem logs.
- Antes do envio, o worker confirma que o evento continua finalizado (ou cancelado, no caso de `event_cancelled`) e que o membro continua escalado. Para indisponibilidade, confirma que o destinatário é admin master ou tem papel `admin`/`leader` na organização do evento, e que o evento continua finalizado e futuro.
- Indisponibilidade usa `notification_job.subject_user_id` e chaves idempotentes por evento, destinatário, membro e instante do registo; ao mudar de estado, jobs pendentes do estado anterior são cancelados.
- Séries no máximo com `WORKER_MAX_ATTEMPTS` tentativas e backoff exponencial (60s até 3600s). No fim de cada tick o worker aplica a retenção configurada.

## Worker

- Ficheiro: `worker/src/index.ts`.
- Reclama lotes com `FOR UPDATE SKIP LOCKED`, marca `processing` e liberta a transação antes de chamar o serviço push.
- Recupera jobs presos em `processing` há mais de 10 minutos.
- Envia com `web-push` usando VAPID; resposta 404/410 revoca a inscrição.
- Regista resultados em `notification_log` sem guardar endpoints ou chaves nos logs.
- Resultado por job: `sent`, `skipped` (sem dispositivos ativos), `cancelled`, `pending` (nova tentativa) ou `failed`.
- Limitação conhecida: o serviço push confirmar a entrega não garante que o sistema operativo mostrou a notificação ao utilizador.

## Monitorização

Consultas úteis no PostgreSQL:

- Último registo de execução do worker: logs JSON do container no Coolify.
- Pendentes: `SELECT count(*) FROM notification_job WHERE status = 'pending';`
- Enviadas/falhadas: `SELECT status, count(*) FROM notification_job GROUP BY status;`
- Atrasadas: `SELECT count(*) FROM notification_job WHERE status = 'pending' AND scheduled_at < now() - interval '10 minutes';`
- Falhas recentes: `SELECT notification_type, status, error_message, created_at FROM notification_log ORDER BY created_at DESC LIMIT 50;`

## Variáveis de ambiente

- `NEXT_PUBLIC_VAPID_PUBLIC_KEY`: chave pública (cliente e worker).
- `VAPID_PRIVATE_KEY`: chave privada (apenas servidor/worker).
- `VAPID_SUBJECT`: ex. `mailto:admin@dominio`.
- `WORKER_BATCH_SIZE`, `WORKER_MAX_ATTEMPTS`, `WORKER_LOG_LEVEL`.
- `NOTIFICATION_RETENTION_DAYS` (90 por omissão) e `AUDIT_RETENTION_DAYS` (365 por omissão).

Gerar chaves com `npx web-push generate-vapid-keys`. Nunca expor a chave privada ao cliente.

## Cliente

- `/notificacoes` deteta plataforma, navegador, modo standalone, suporte push e permissão. Usa `navigator.userAgentData.platform` quando disponível (Chrome/Chromium), com fallback para `navigator.platform` em Safari/Firefox.
- O estado de permissão é reativo: atualiza logo após `Notification.requestPermission()` e acompanha alterações externas via Permissions API, foco da janela e visibilidade da página.
- No iPhone, a ativação só é permitida em modo standalone (app adicionada ao ecrã inicial) e iOS/iPadOS 16.4+.
- A permissão só é pedida após clique explícito em "Ativar notificações neste dispositivo".
- Logout tenta revogar a inscrição push do dispositivo atual antes de terminar sessão.
- Service Worker (`public/sw.js`) mostra a notificação e abre/foca `/eventos/[id]` ao clicar.
- Ao abrir a ecrã inicial (`/`) num telemóvel, Android ou iOS, fora do modo standalone, o tour de instalação abre automaticamente em bottom sheet. Fechar o tour vale apenas para a sessão aberta; ao abrir o app de novo o tour volta a aparecer enquanto não estiver instalado. No computador e no modo instalado não aparece.
- O tour adapta os desenhos e o texto ao navegador: Safari, outros navegadores no iPhone/iPad (passo para abrir no Safari, com copiar endereço), Chrome e Samsung Internet no Android.
- O guia em `/notificacoes` usa os mesmos passos e ilustrações do tour, com opção de rever as instruções. No desktop mostra apenas a orientação para instalar no telemóvel.
