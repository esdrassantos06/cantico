# Testes

## Ferramenta

- **Vitest** (`vitest.config.ts`) para testes unitários e de contrato.

## Como Executar

```bash
pnpm test
```

Para modo watch durante o desenvolvimento:

```bash
pnpm test:watch
```

## Cobertura Atual (Fase 1)

- `src/lib/env.test.ts`: Validação de variáveis de servidor e públicas, protocolos `postgres://`/`postgresql://`, formato `HH:MM` e fallbacks.
- `src/lib/cache/tags.test.ts`: Geração determinística de cache tags e lista explícita de domínios não cacheáveis.
- `src/app/manifest.test.ts`: Validação do Web App Manifest (`standalone`, `start_url`, `scope`, ícones).
- `worker/src/logger.test.ts`: Redação de chaves sensíveis nos logs estruturados do worker.

## Verificações Adicionais (CI)

```bash
pnpm typecheck
pnpm lint
pnpm build
```
