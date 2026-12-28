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

O Bloco C adiciona suporte offline real: o service worker em `public/sw.js` usa um manifesto de precache gerado no build (`public/sw-precache.js`), lê snapshots do IndexedDB por utilizador em `/offline/eventos` e `/offline/repertorio` e bloqueia mutações quando não há ligação. O IndexedDB é limpo no logout e pelo botão “Limpar dados offline”.

Alterações ao setlist feitas por ministros são guardadas em `event_setlist_review` com o snapshot aprovado e só ficam visíveis nas páginas públicas e para membros comuns depois de aceites por líder/admin/master; a página do evento mostra o rascunho a quem pode editar e os controlos de aceitar/rejeitar a quem aprova.

O repertório suporta tags por organização, última vez cantada derivada de eventos finalizados, preview inline de YouTube/Spotify sujeito à CSP e exportação CSV ou impressão em `/repertorio/imprimir`. O admin master dispõe de `/admin/master` com resumo global, pesquisa de organizações, totais de membros com suborganizações, atalhos para configurações e troca de contexto; o painel liga diretamente `/admin/organizacoes?organizacao=<id>`. O menu da conta mantém os itens de administração e o mesmo conjunto aparece na navegação da organização para admins/master fora de suborganizações. A administração inclui `/admin/configuracoes` (configuração inicial, definições por organização, identidade, tags e estado não secreto do ambiente) e `/admin/estatisticas` com dados agregados em cache curto.

A página inicial agrega avisos, dízimos e ofertas, sugestões de louvores (com pré-preenchimento do repertório e gestão por líderes/admins), ensaios e presença online (`user_presence`, heartbeat a cada 45 segundos). Os esquemas de tema completos (Verde-água, Azul, Violeta, Rosa, Âmbar, Ardósia e OLED/Off-white) aplicam-se por atributos `data-theme-light`/`data-theme-dark` no `<html>`, com script precoce e preferência guardada em `localStorage`.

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
