# Base de Dados

## Motor e ORM

- **SGBD**: PostgreSQL 17
- **ORM**: Drizzle ORM (`drizzle-orm/node-postgres`)
- **Migrations**: Versionadas em `drizzle/` via `drizzle-kit`

## Schema Atual (Fases 1 a 8)

### `rehearsal`, `rehearsal_participant` (Bloco H)

- `rehearsal`: ensaio da organização (`kind` `fixed` ou `extraordinary`), `weekday` para fixos, `date` para extraordinários, `start_time`, `description`, `replaces_rehearsal_id` opcional, `cancelled_at` para cancelamento lógico e auditoria básica.
- `rehearsal_participant`: participantes por ensaio (PK composta, FKs cascade).
- `organization.enabled_modules` inclui `rehearsals` por omissão; a migração `0020` adiciona-o às organizações existentes.
- `notification_job` e `notification_log` aceitam `rehearsal_id` e `event_id` opcional para notificações de ensaios.

### `organization`, `organization_member` (multitenancy)

- `organization.logo_url` (logo pequena), `organization.logo_large_url` (logo grande), `organization.favicon_url`, `organization.logo_invert_theme` e `organization.logo_large_invert_theme`: URLs públicas no object storage para identidade visual da organização, tema de inversão independente de cada logo (`none`, `dark`, `light` ou `both`) e `organization.hide_brand_name` para ocultar o nome no cabeçalho.

- `user.is_master_admin`: papel global de admin master, com acesso a todas as organizações principais e suborganizações.

- `organization`: tenant principal (`parent_id` nulo) ou suborganização (`parent_id` da organização principal). `kind`: `church`, `band`, `other` ou `suborganization`. `ministry_type` define o tipo da suborganização (`worship`, `diaconate`, `kids` ou `other`; `none` na organização principal) e `ministry_icon` guarda o ícone predefinido escolhido (`music`, `heart`, `kids`, `users`, `book`, `mic`, `sparkles`, `handheart` ou `church`). `enabled_modules` define os módulos visíveis (`home`, `repertoire`, `events`, `agenda`, `history`, `notifications`). As suborganizações não têm admin próprio.
- `organization_member`: associação utilizador/organização com papel (`admin`, `leader`, `minister`, `member`). O papel efetivo é o da organização principal; associações a suborganizações usam `member`.
- `event`, `song`, `invitation`, `installation_setting` e `audit_log` têm `organization_id` obrigatório.

### `ministry`, `user_ministry` (legado)

- `ministry`: ministérios da instalação (`id`, `name` único, `created_at`).
- `user_ministry`: associação membro/ministério (PK composta, FKs cascade).

### `song` (campos da Fase 8 e BPM)

- `original_key`: resumo do tom original da primeira versão, usado em listagens e pesquisas.
- `chords_url`: resumo do link de cifra da primeira versão.
- `chords_verified`: indica se a cifra da primeira versão foi verificada manualmente.
- `bpm`: resumo do andamento da primeira versão em batidas por minuto.

### `song_version` (campos por versão)

- `original_key`: tom original opcional da versão.
- `bpm`: andamento opcional da versão, inteiro entre 20 e 400.
- `chords_url`, `chords_verified`, `youtube_url`, `youtube_music_url` e `spotify_url`: dados próprios de cada versão.
- `musical_key`: campo legado mantido sincronizado com `original_key` para compatibilidade com tons já existentes; a interface usa apenas `original_key`.
- A migração `0037_orange_nitro.sql` adiciona `original_key` e `bpm` às versões existentes a partir dos valores ao nível da música, sem perder dados antigos.

### `member_unavailability`

Indisponibilidade por evento: `event_id` (cascade), `user_id` (cascade), `created_at`, `updated_at` e `substituted_at` (preenchido quando o admin substitui o membro). Único por `(event_id, user_id)`, com índices em `event_id` e `user_id`. Não existem intervalos de datas nem motivos clínicos.

`notification_job.subject_user_id` (opcional, FK `user.id` set null) identifica o membro a que se refere uma notificação de disponibilidade.

### `user_presence` (Bloco G/L)

- `user_id` (PK, FK `user.id` cascade) e `last_seen_at`; usado para contagem de membros online e lista para líderes/admins (janela de 2 minutos).

### `user_avatar`

Avatar de músico por utilizador: `user_id` (PK, FK `user.id` cascade), `config` jsonb com as opções validadas de cabeça, pele, olhar, cabelo, chapéu, acessório, roupa, calçado e instrumento, `created_at` e `updated_at`. A ausência de registo equivale ao avatar padrão.

### `song_suggestion` (Bloco L)

Sugestões de louvores por organização: `organization_id`, `user_id`, `title`, `artist`, `link`, `note`, `created_at`.

### `event_setlist_review`

Revisão pendente do setlist de um evento: `event_id` (PK, FK `event.id` cascade), `organization_id` (FK `organization.id` cascade), `requested_by` (FK `user.id` set null), `requested_at` e `snapshot` jsonb com o setlist aprovado antes das alterações do ministro. Existe enquanto houver alterações pendentes de aprovação.

### `invite_link`, `pending_member` (Bloco K)

- `invite_link`: link reutilizável por organização com `token_hash` único (SHA-256), `expires_at` (1 hora), `revoked_at` e `created_by`.
- `pending_member`: pedido de adesão criado pelo link com `organization_id`, `name`, `email`, `password_hash` e `created_at`; único por `(organization_id, email)`.

### `event_share`

Link público de evento: `event_id` (cascade), `token` nullable e vazio (coluna legada), `token_hash` único e obrigatório (SHA-256 do token), `created_by` (set null), `created_at`, `revoked_at`. A aplicação guarda e procura apenas `token_hash`.

### `audit_log`

Registo de ações sensíveis: `actor_user_id` (FK `user.id`, set null), `action`, `entity_type`, `entity_id`, `metadata` jsonb sanitizado, `ip`, `created_at`. Índices por `created_at` e por `(entity_type, entity_id)`. A retenção é limpa pelo worker conforme `AUDIT_RETENTION_DAYS`.

### `push_subscription`, `notification_job`, `notification_log`

- `push_subscription`: inscrição por dispositivo (`endpoint` único, `p256dh`, `auth`, `device_label`, `user_agent`, `revoked_at`).
- `notification_job`: agendamento (`event_id`, `rehearsal_id`, `organization_id`, `user_id`, `notification_type`, `scheduled_at`, `read_at`, `status`, `idempotency_key` único, `attempts`, `next_attempt_at`, `locked_at`, `sent_at`, `error_message`). Tipos: `event_published`, `reminder_24h`, `reminder_day`, `event_updated`, `event_cancelled`, `member_unavailable`, `member_available`, `rehearsal_created`, `rehearsal_replaced`, `rehearsal_updated`, `rehearsal_cancelled`, `rehearsal_reminder_24h`, `setlist_review_requested`, `setlist_review_approved`, `setlist_review_rejected`, `song_suggestion_created`, `song_suggestion_added`, `song_suggestion_removed`, `member_approval_requested`, `member_substituted` e `event_meeting_summary`. `organization_id` identifica notificações ao nível da organização e `read_at` a leitura na central de notificações.
- `notification_log`: histórico de envio por subscrição (`status`, `sent_at`, `error_message`), com índice em `created_at` para retenção.
- `notification_job`: índice composto em `(updated_at, status)` para a limpeza de jobs terminais.

### `event`, `event_minister`, `event_song`

- `event.event_type` (`service`/`meeting`) e `event.meeting_type` (escolha exclusiva entre `extraordinary_meeting` e `monthly_meeting`, com `technical_rehearsal` opcional, guardados como lista JSON em texto; valores únicos antigos continuam legíveis).
- `event.meeting_summary` (jsonb, migração `0038_daily_sumo.sql`): lista de blocos `{ type, text }` do sumário da reunião, com tipos `heading`, `subheading`, `paragraph`, `quote` e `list`.
- `event_minister.is_guest` identifica o participante fixo `Convidado(a)`, com `user_id` opcional.

- `event`: nome, `event_date` obrigatória, `start_time` opcional, responsável, estado (`draft`/`finalized`/`cancelled`), `calendar_sequence` (incrementado quando o evento finalizado muda, para `SEQUENCE` do ICS) e auditoria.
- `event_minister`: membro escalado por evento (`assignment`, `is_minister`), único por `(event_id, user_id)`.
- `event_song`: snapshot imutável do item de setlist (`slot` único por evento, categoria, posição, música/versão de origem opcionais, título, artista, versão, intérprete, URL, tom, BPM e banco).

### `user_instrument_tag`

Tags pessoais de instrumentos e habilidades (PK composta `user_id` + `tag`).

### `song`, `song_version`, `user_song_preference`

- `song_version`: `youtube_url`, `youtube_music_url`, `spotify_url`, `musical_key`, `chords_url` e `chords_verified` (pelo menos um link de mídia por versão). `url` continua como link principal para compatibilidade e previews.

- `song_tag`: tags de músicas por organização (`organization_id`, `name`, `color`), únicas por `(organization_id, name)`.
- `song_tag_link`: associação música/tag (PK composta, FKs cascade).
- `installation_setting`: única por `(organization_id, key)`; guarda definições operacionais por organização, como `default_event_time` e `onboarding_completed_at`.
- Índices adicionais: `event(status, event_date)` para listagens e estatísticas e `event_song(song_id)` para contagens de uso.

- `song`: música com `bank` (`official`/`external`), `title`, `main_artist` e `created_by`.
- `song_version`: versão/gravação ligada a `song` (`url` obrigatório; `label` e `performer` opcionais).
- `user_song_preference`: tom preferido por utilizador e música (PK composta `user_id` + `song_id`, `preferred_key`).

### `user`, `session`, `account`, `verification`

Tabelas do Better Auth. `user` inclui `role` (`admin`/`user`, predefinido `user`), `is_master_admin` para o admin master global, `bio` para a descrição curta opcional (até 100 caracteres) e email único.

### `invitation`

Convites de acesso criados por administradores.

| Coluna        | Tipo          | Restrições                   | Descrição                     |
| ------------- | ------------- | ---------------------------- | ----------------------------- |
| `id`          | `uuid`        | PK, `defaultRandom()`        | Identificador único           |
| `email`       | `text`        | `not null`                   | Email convidado (normalizado) |
| `role`        | `text`        | `not null`, `default 'user'` | Papel atribuído no aceite     |
| `token`       | `text`        | `not null`, `unique`         | Token aleatório do link       |
| `invited_by`  | `text`        | FK `user.id`, `set null`     | Administrador que convidou    |
| `expires_at`  | `timestamptz` | `not null`                   | Expiração (7 dias)            |
| `accepted_at` | `timestamptz` | nullable                     | Momento do aceite             |
| `created_at`  | `timestamptz` | `defaultNow()`, `not null`   | Criação                       |

### `installation_setting`

Armazena configurações por organização (avisos, dízimos/ofertas, horário padrão e onboarding), únicas por `(organization_id, key)`.

| Coluna        | Tipo          | Restrições                 | Descrição             |
| ------------- | ------------- | -------------------------- | --------------------- |
| `id`          | `uuid`        | PK, `defaultRandom()`      | Identificador único   |
| `key`         | `text`        | `not null`, `unique`       | Chave da configuração |
| `value`       | `text`        | `not null`                 | Valor serializado     |
| `description` | `text`        | nullable                   | Descrição legível     |
| `created_at`  | `timestamptz` | `defaultNow()`, `not null` | Criação               |
| `updated_at`  | `timestamptz` | `defaultNow()`, `not null` | Última atualização    |

## Migrations

- `drizzle/0000_demonic_baron_strucker.sql`: Criação inicial da tabela `installation_setting`.
- `drizzle/0001_soft_lifeguard.sql`: Tabelas de autenticação Better Auth e `invitation`.
- `drizzle/0002_flashy_shocker.sql`: Tabelas de repertório (`song`, `song_version`, `user_song_preference`).
- `drizzle/0003_quick_maggott.sql`: Torna `song_version.label` e `song_version.performer` opcionais.
- `drizzle/0004_quiet_gabe_jones.sql`: Cria `event`, `event_minister`, `event_song` e `user_instrument_tag`.
- `drizzle/0005_perfect_annihilus.sql`: Cria `push_subscription`, `notification_job` e `notification_log`.
- `drizzle/0006_magical_james_howlett.sql`: Cria `event_share`.
- `drizzle/0007_wise_runaways.sql`: Campos de tom/cifra em `song` e tabelas `ministry`/`user_ministry`.
- `drizzle/0008_round_sinister_six.sql`: Adiciona `song.bpm` e `event_song.bpm` (ambas nullable).
- `drizzle/0009_share_token_hash.sql`: Fase 1 da partilha, adiciona `event_share.token_hash`, preenche com SHA-256 dos tokens existentes e cria restrição única.
- `drizzle/0010_share_token_cleanup.sql`: Fase 2 da partilha, remove `NOT NULL` de `event_share.token` e limpa os tokens em claro.
- `drizzle/0011_audit_log_and_retention_indexes.sql`: Cria `audit_log` e índices de retenção em `notification_job` e `notification_log`.
- `drizzle/0012_event_calendar_sequence.sql`: Adiciona `event.calendar_sequence` para o `SEQUENCE` do calendário ICS.
- `drizzle/0013_organizations_multitenancy.sql`: Cria `organization` e `organization_member`, cria a organização principal inicial, preenche `organization_id` nos dados existentes, converte ministérios em suborganizações e migra membros e `user_ministry` para `organization_member`.
- `drizzle/0014_master_admin_role.sql`: Adiciona `user.is_master_admin` e promove os admins existentes a admin master.
- `drizzle/0015_organization_modules.sql`: Adiciona `organization.enabled_modules` com todos os módulos por omissão.
- `drizzle/0028_user_avatar.sql`: Cria `user_avatar` para guardar a configuração do avatar de cada utilizador.
- `drizzle/0029_organization_logo_invert.sql`: Adiciona `organization.logo_invert_theme` para a inversão da logo por tema.
- `drizzle/0033_organization_logo_large.sql`: Adiciona `organization.logo_large_url` e `organization.logo_large_invert_theme` para a logo grande e a sua inversão independente.
- `drizzle/0034_organization_hide_brand_name.sql`: Adiciona `organization.hide_brand_name` para ocultar o nome da organização no cabeçalho.
- `drizzle/0035_notifications_org_and_feedback.sql`: Adiciona `notification_job.organization_id` para notificações ao nível da organização.
- `drizzle/0036_notification_inbox_read_at.sql`: Adiciona `notification_job.read_at` e índice `(user_id, read_at)` para a central de notificações.
- `drizzle/0030_user_bio.sql`: Adiciona `user.bio` para a descrição curta do perfil.
- `drizzle/0031_organization_ministry_type.sql`: Adiciona `organization.ministry_type` e preenche o tipo das suborganizações existentes pelo nome (`worship`, `diaconate`, `kids` ou `other`).
- `drizzle/0032_organization_ministry_icon.sql`: Adiciona `organization.ministry_icon` e define os ícones iniciais conforme o tipo de ministério.
- `drizzle/0038_daily_sumo.sql`: Adiciona `event.meeting_summary` (jsonb) para o sumário da reunião em blocos.

### Como aplicar

```bash
pnpm db:migrate
```

### Regras de Integridade

- Nenhuma alteração manual em produção sem migration correspondente.
- Em produção, usar utilizadores PostgreSQL distintos e com privilégios mínimos para a aplicação web e para o worker.
