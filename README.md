<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/brand/logo-primary-dark.svg">
    <img src="public/brand/logo-primary-light.svg" alt="Cântico" width="244" height="64">
  </picture>
</p>

# Cântico · Repertório, Eventos, Escalas e Notificações

Aplicação web progressiva (PWA), mobile-first, para gestão de repertório musical, versões de músicas, eventos, setlists, ensaios e escalas de ministros de louvor. Suporta várias organizações principais e suborganizações na mesma instalação, com admin master global.

## Funcionalidades Principais

- Repertório Oficial e Externas com versões, tons, BPM, cifra, links YouTube/YouTube Music/Spotify e pré-visualização de mídia.
- Eventos, reuniões, setlists com limites e snapshots, ensaios fixos e extraordinários, equipa, convidados e indisponibilidade por evento.
- Escalas, agenda mensal, histórico por mês, partilha pública de eventos e músicas com QR, ICS e impressão.
- Notificações Web Push com worker dedicado, lembretes automáticos e inscrições por dispositivo.
- Organizações, suborganizações, módulos ativos, convites por email ou link, aprovação de membros e admin master.
- Página inicial com avisos, dízimos e ofertas e presença online; na organização principal funciona como hub de suborganizações, e os ensaios e sugestões de louvores ficam no contexto do ministério de Louvor.
- Avatares de músico personalizáveis em `/perfil/avatar`, com overdrive `Palco vivo`, visíveis no menu, na página inicial, no perfil e no diretório `/membros`, com descrição curta e perfis de membros do mesmo ministério sem email.
- Identidade da organização com nome, logo pequena para computador, logo grande para telemóvel, favicon separado, inversão de cores independente por logo, opção de ocultar o nome no cabeçalho, SEO dinâmico com a marca da organização, esquemas de tema claros/escuros (incluindo OLED/Off-white) e PWA offline com IndexedDB.

## Idioma

A aplicação está em **português europeu (PT-PT)**. O inglês está previsto para o futuro através de `next-intl` e catálogos de tradução; ver [docs/I18N.md](docs/I18N.md).

## Stack Principal

- **Aplicação Web**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, shadcn/ui, Impeccable
- **Base de Dados**: PostgreSQL 17 + Drizzle ORM + migrations versionadas (`drizzle-kit`)
- **Autenticação**: Better Auth com sessões, convites, login Google opcional e recuperação de palavra-passe
- **Armazenamento de Objetos**: Garage S3-compatible no Coolify para as duas logos e o favicon
- **Rate Limiting**: Redis com TLS e fallback em memória
- **Notificações**: Web Push com worker Node.js dedicado e Cron Job no Coolify
- **Email**: Brevo
- **Validação**: Zod
- **Testes**: Vitest, Playwright e axe
- **Infraestrutura**: Vercel (app web), VPS com Coolify (PostgreSQL, Redis, Garage S3, worker e Cron Jobs), GitHub Actions (CI)

## Requisitos Locais

- Node.js 22+
- pnpm 12+
- Docker (opcional, para PostgreSQL local via `docker-compose.yml`)

## Instalação e Execução Local

1. Copie o ficheiro de variáveis de ambiente:

```bash
cp .env.example .env.local
```

2. Suba o PostgreSQL local (opcional, via Docker):

```bash
docker compose up -d
```

3. Instale as dependências e aplique as migrations:

```bash
pnpm install
pnpm db:migrate
```

4. Inicie o servidor de desenvolvimento:

```bash
pnpm dev
```

## Scripts Disponíveis

- `pnpm dev`: Inicia a aplicação em desenvolvimento
- `pnpm build`: Aplica migrations pendentes e gera o build de produção
- `pnpm start`: Inicia o servidor de produção
- `pnpm typecheck`: Verifica tipos TypeScript (`tsc --noEmit`)
- `pnpm lint`: Executa o ESLint sem avisos
- `pnpm lint:fix`: Corrige automaticamente problemas de ESLint
- `pnpm format`: Formata o repositório com Prettier
- `pnpm format:check`: Verifica a formatação com Prettier
- `pnpm test`: Executa os testes automatizados com Vitest
- `pnpm test:e2e`: Executa os testes Playwright com base de dados temporária
- `pnpm test:integration`: Executa os testes de integração contra PostgreSQL
- `pnpm check:secrets`: Verifica segredos em ficheiros versionados
- `pnpm auth:create-admin`: Cria o primeiro administrador a partir de `ADMIN_EMAIL`/`ADMIN_PASSWORD`
- `pnpm db:generate`: Gera migrations a partir do schema Drizzle
- `pnpm db:migrate`: Aplica migrations pendentes no PostgreSQL
- `pnpm db:studio`: Abre o Drizzle Studio

## Documentação

- [Plano de Desenvolvimento](docs/DEVELOPMENT-PLAN.md)
- [Plano de Evolução](docs/EVOLUTION-PLAN.md)
- [Arquitetura](docs/ARCHITECTURE.md)
- [Base de Dados](docs/DATABASE.md)
- [Variáveis de Ambiente](docs/ENVIRONMENT.md)
- [Infraestrutura](docs/INFRASTRUCTURE.md)
- [Deploy](docs/DEPLOYMENT.md)
- [Segurança](docs/SECURITY.md)
- [Testes](docs/TESTING.md)
- [Idioma e Internacionalização](docs/I18N.md)
- [Estado do Projeto](docs/PROJECT-STATUS.md)
- [Design](DESIGN.md)
- [Produto](PRODUCT.md)
- [Fase 1: Fundação](docs/phases/phase-01-foundation.md)
- [Fase 2: Autenticação](docs/phases/phase-02-authentication.md)
- [Fase 3: Repertório](docs/phases/phase-03-repertoire.md)
- [Fase 4: Eventos e Setlists](docs/phases/phase-04-events-and-setlists.md)
- [Autenticação](docs/AUTHENTICATION.md)
- [Regras de Negócio](docs/BUSINESS-RULES.md)
- [Notificações](docs/NOTIFICATIONS.md)
- [Fase 5: PWA e Notificações](docs/phases/phase-05-pwa-and-notifications.md)
- [Fase 6: Compartilhamento Público](docs/phases/phase-06-public-sharing.md)
- [Fase 7: Testes e Produção](docs/phases/phase-07-testing-and-production.md)
- [Fase 8: Funcionalidades Avançadas](docs/phases/phase-08-advanced-membership.md)
- [Changelog](docs/CHANGELOG.md)
- [Política de Privacidade](src/app/privacidade/page.tsx)
- [Guia para Agentes](AGENTS.md)

## Contribuição

O repositório está aberto a contribuições. Lê o [CONTRIBUTING.md](CONTRIBUTING.md), o [Código de Conduta](CODE_OF_CONDUCT.md) e o [AGENTS.md](AGENTS.md) antes de abrir uma issue ou Pull Request.

- Usa os templates em `.github/ISSUE_TEMPLATE/` para bugs e sugestões.
- Corre `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm format:check` e `pnpm check:secrets` antes de submeter.
- Atualiza a documentação em `docs/`, o `docs/CHANGELOG.md` e a versão em `package.json` e `worker/package.json`.
- Para vulnerabilidades, segue o [SECURITY.md](SECURITY.md) e não abras uma issue pública.

## Licença

A licença ainda não foi definida. Contacta os mantenedores antes de reutilizar o código fora do âmbito de contribuição ou fork pessoal.
