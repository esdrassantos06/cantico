# Base de Dados

## Motor e ORM

- **SGBD**: PostgreSQL 17
- **ORM**: Drizzle ORM (`drizzle-orm/node-postgres`)
- **Migrations**: Versionadas em `drizzle/` via `drizzle-kit`

## Schema Atual (Fase 1)

### `installation_setting`

Armazena configurações globais desta instalação independente (sem multi-tenancy).

| Coluna | Tipo | Restrições | Descrição |
|---|---|---|---|
| `id` | `uuid` | PK, `defaultRandom()` | Identificador único |
| `key` | `text` | `not null`, `unique` | Chave da configuração |
| `value` | `text` | `not null` | Valor serializado |
| `description` | `text` | nullable | Descrição legível |
| `created_at` | `timestamptz` | `defaultNow()`, `not null` | Criação |
| `updated_at` | `timestamptz` | `defaultNow()`, `not null` | Última atualização |

## Migrations

- `drizzle/0000_demonic_baron_strucker.sql`: Criação inicial da tabela `installation_setting`.

### Como aplicar

```bash
pnpm db:migrate
```

### Regras de Integridade

- Nenhuma alteração manual em produção sem migration correspondente.
- Em produção, usar utilizadores PostgreSQL distintos e com privilégios mínimos para a aplicação web e para o worker.
