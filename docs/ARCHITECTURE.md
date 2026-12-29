# Arquitetura

## Visão Geral

A solução separa claramente quatro componentes:

1. **Aplicação Web (`src/`)**: Next.js App Router (frontend, Server Actions, Route Handlers e lógica de negócio), hospedada na Vercel. As imagens de identidade são servidas por `/api/media/[...key]` a partir do armazenamento de objetos.
2. **Base de Dados (`drizzle/`, `src/lib/db/`)**: PostgreSQL gerido pelo Coolify na VPS, sem exposição pública da porta `5432`.
3. **Worker de Notificações (`worker/`)**: Processo Node.js independente em container separado no Coolify, sem porta pública exposta, acionado periodicamente (a cada minuto) via Cron Job do Coolify.
4. **Armazenamento de Objetos e Redis (`Coolify`)**: Garage S3-compatible para logo/favicon e Redis com TLS para rate limiting partilhado, ambos externos à Vercel e configurados por variáveis de ambiente.

## Organização de Pastas

```text
├── .github/workflows/ci.yml   # CI (typecheck, lint, test, build)
├── drizzle/                   # Migrations SQL versionadas
├── docs/                      # Documentação técnica e por fase
├── public/
│   ├── icons/                 # Ícones PWA (192, 512, apple-touch-icon)
│   └── sw.js                  # Service Worker base
├── src/
│   ├── app/
│   │   ├── api/health/        # Health check da aplicação e PostgreSQL
│   │   ├── globals.css        # Tokens Impeccable + Tailwind v4 + shadcn/ui
│   │   ├── layout.tsx         # Layout raiz, fontes e metadados PWA
│   │   ├── manifest.ts        # Web App Manifest nativo do Next.js
│   │   ├── error.tsx          # Error boundary de rotas com tentativa novamente
│   │   ├── global-error.tsx   # Error boundary global com html/body próprios
│   │   ├── not-found.tsx      # Página 404
│   │   └── page.tsx           # Página inicial (shell Operate)
│   ├── components/
│   │   ├── layout/            # AppShell responsivo (bottom nav mobile + rail desktop)
│   │   ├── pwa/               # Registo do Service Worker, tour de instalação e ilustrações
│   │   ├── system/            # StatusScreen partilhado para 404 e erros
│   │   └── ui/                # Componentes base shadcn/ui
│   └── lib/
│       ├── cache/             # Tags e helpers de invalidação (Next.js 16)
│       ├── db/                # Conexão Pool + Drizzle ORM + Schema
│       ├── env.ts             # Validação de variáveis de ambiente com Zod
│       └── utils.ts           # Utilitários de classe Tailwind
└── worker/
    ├── Dockerfile             # Container não-root sem EXPOSE
    └── src/
        ├── index.ts           # Entrypoint do tick do worker
        └── logger.ts          # Logger JSON com redação de segredos
```

## Estratégia de Cache

O Next.js 16 está configurado com `cacheComponents: true`. As tags em `src/lib/cache/tags.ts` definem os únicos domínios elegíveis para cache partilhado (listas estáveis do repertório oficial, músicas externas e páginas públicas de músicas), com invalidação imediata via `revalidateTag`.

Sessões, permissões, preferências individuais, eventos em edição, escalas e inscrições push privadas estão explicitamente eliminados de cache partilhado.

O Bloco C adiciona suporte offline real: o service worker em `public/sw.js` usa um manifesto de precache gerado no build (`public/sw-precache.js`), lê snapshots do IndexedDB por utilizador em `/offline/eventos` e `/offline/repertorio` e bloqueia mutações quando não há ligação. O IndexedDB é limpo no logout e pelo botão “Limpar dados offline”. Em desenvolvimento o service worker não é registado e os registos e caches `cantico-*` existentes são removidos, para evitar que assets antigos de `/_next/static` fiquem presos em cache durante o desenvolvimento.

Alterações ao setlist feitas por ministros são guardadas em `event_setlist_review` com o snapshot aprovado e só ficam visíveis nas páginas públicas e para membros comuns depois de aceites por líder/admin/master; a página do evento mostra o rascunho a quem pode editar e os controlos de aceitar/rejeitar a quem aprova.

O repertório suporta tags por organização, última vez cantada derivada de eventos finalizados, preview inline de YouTube/Spotify sujeito à CSP e exportação CSV ou impressão em `/repertorio/imprimir`. O admin master dispõe de `/admin/master` com resumo global, pesquisa de organizações, totais de membros com suborganizações, atalhos para configurações e troca de contexto; o painel liga diretamente `/admin/organizacoes?organizacao=<id>`. O menu da conta mantém os itens de administração e o mesmo conjunto aparece na navegação da organização para admins/master fora de suborganizações. A administração inclui `/admin/configuracoes` (configuração inicial, definições por organização, identidade, tags e estado não secreto do ambiente), `/admin/estatisticas` com dados agregados em cache curto e `/admin/ajuda`, um guia estático protegido por `requireLeader` que explica cada área de administração com ligações diretas e resumo de permissões por papel.

A página inicial agrega avisos, dízimos e ofertas e presença online (`user_presence`, heartbeat a cada 45 segundos). Na organização principal funciona como hub de suborganizações, com atalhos da organização e sem ensaios nem sugestões. Ensaios e sugestões de louvores (com pré-preenchimento do repertório, remoção automática da sugestão ao guardar a música e gestão por líderes/admins ou pelo autor) só são carregados e mostrados no contexto da suborganização de Louvor. O contexto de Louvor é identificado pelo campo explícito `organization.ministry_type` (`worship`), normalizado por `src/lib/organizations/ministry.ts`, e não pelo nome; `requireWorshipModule` protege a rota e as ações de ensaios, e as ações de sugestões validam o mesmo contexto no servidor. O ícone de cada suborganização vem de `organization.ministry_icon` e é escolhido entre presets em `src/lib/organizations/ministry-icons.ts`, renderizados pelo componente `MinistryIcon`. Os esquemas de tema completos (Verde-água, Azul, Violeta, Rosa, Âmbar, Ardósia e OLED/Off-white) aplicam-se por atributos `data-theme-light`/`data-theme-dark` no `<html>`, com script precoce e preferência guardada em `localStorage`.

Os avatares de músico são configurações JSON validadas (`src/lib/avatar/config.ts`) persistidas em `user_avatar` e renderizadas por um SVG React em camadas (`src/components/avatar/musician-avatar.tsx`). O editor em `/perfil/avatar` guarda através de `src/app/perfil/avatar-actions.ts`, com rate limit e auditoria; o avatar do utilizador é carregado pelo `AppShell`, pela homepage, pelo perfil e pelo diretório `/membros`. Este diretório e `/membros/[id]` consultam apenas membros da organização ativa e devolvem DTOs sem email. O overdrive do editor usa `motion` para transições de camadas, brilho de palco e pulse do instrumento; ao guardar, a origem do avatar é passada por `sessionStorage` e o perfil executa um morph FLIP com `AvatarMorphFlight`, com fallback para movimento reduzido. O componente `AvatarMotion` aplica o balanceio em repouso e o pulse do instrumento em todos os avatares da aplicação, incluindo homepage, perfis, diretório de membros, menu da conta, administração, convites e editor.

Os metadados das páginas autenticadas são construídos por `src/lib/organization-metadata.ts`, que reutiliza `getCurrentUser` em cache privado para compor título, Open Graph, Twitter, logo grande (com fallback para a pequena) e favicon com a marca da organização ativa. Cada organização tem uma logo pequena para o computador e uma logo grande para o telemóvel, com inversão independente definida em `organization.logo_invert_theme` e `organization.logo_large_invert_theme`, normalizada por `src/lib/brand/logo-invert.ts` e aplicada no `AppShell` e no `PublicShell` através de classes `invert`/`dark:invert`; o formulário de identidade mostra a pré-visualização de cada logo nos dois temas e permite ocultar o nome no cabeçalho (`organization.hide_brand_name`). O favicon é usado apenas como ícone do separador e dos metadados, sem substituir a logo.

A aplicação é multi-tenant por `organization_id`, com organização principal e suborganizações; o contexto ativo é resolvido em `src/lib/organizations/context.ts` e o switcher no menu usa uma server action em `src/app/organizacoes/actions.ts`.

A CSP é estática em `next.config.ts`, sem nonce, para continuar compatível com `cacheComponents` e PPR. As páginas de partilha e o futuro endpoint ICS enviam `Cache-Control: no-store` e `Referrer-Policy: no-referrer`. O rate limiting usa Redis partilhado com fallback em memória, e o proxy continua em Node.js sem exportar `runtime`.

As ecrãs autenticadas usam `"use cache: private"` com `cacheLife("minutes")`, incluindo `getCurrentUser` em `src/lib/auth/session.ts`. Esta cache vive apenas na memória do cliente por sessão, não é persistida no servidor entre pedidos e permite que o App Shell prefetched apresente o conteúdo na navegação sem repetir skeletons. Todos os links internos usam `prefetch` (incluindo o App Shell, navegação lateral/inferior e rotas dinâmicas), e a troca de rota não usa animações de entrada com opacidade ou atraso para o conteúdo aparecer no primeiro frame. As mutações limpam a cache de cliente das ecrãs afetadas via `revalidatePath` e helpers como `revalidateEventViews` em `src/lib/cache/index.ts`; alterações externas refrescam na navegação após a janela de stale.

O feedback de ações no cliente usa toasts do shadcn (Sonner) montados no layout raiz (`Toaster` em `src/components/ui/sonner.tsx`), mantendo erros de validação de campo inline junto aos formulários. Ações de servidor que antes redirecionavam devolvem agora um resultado (`success`, `error` ou identificador) para que o cliente mostre o toast e faça a navegação (`router.push`/`router.refresh`) de forma consistente.

No telemóvel, a app instalada guarda a última aba principal em `localStorage` (`src/lib/navigation/last-tab.ts`) e a restaura quando arranca em `/`. A navegação ativa também sincroniza com o URL ao retomar a página (`pageshow`, `popstate` e `visibilitychange`), e o logout limpa a aba guardada.

## Estados de Erro e 404

`src/app/error.tsx`, `src/app/global-error.tsx` e `src/app/not-found.tsx` usam o componente partilhado `StatusScreen` (`src/components/system/status-screen.tsx`) com a marca, `ThemeToggle`, recuperação e ações consistentes. O erro de rota expõe `reset` e a referência `error.digest` quando existe; o erro global renderiza `html`/`body` próprios, carrega as fontes e o `ThemeProvider`, e usa navegação completa para o início.

## Build e Migrations

O script `build` executa `drizzle-kit migrate && next build`. Em produção na Vercel, o `ignoreCommand` de `vercel.json` só permite o build de produção, aplicando migrations pendentes antes de publicar a aplicação. `drizzle.config.ts` reutiliza a configuração SSL de `src/lib/db/ssl.ts` (`DATABASE_SSL`, `DATABASE_SSL_CA`, `DATABASE_SSL_REJECT_UNAUTHORIZED`).

## Internacionalização

A interface, emails, notificações e erros usam português europeu (PT-PT). O plano para adicionar inglês no futuro com `next-intl` e ficheiros de mensagens está em `docs/I18N.md`.
