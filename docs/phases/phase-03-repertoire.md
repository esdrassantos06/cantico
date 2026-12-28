# Fase 3: Repertório Musical

## 1. Objetivo da Fase

Permitir gerir os dois bancos independentes de músicas (Oficial e Externas), com múltiplas versões/gravações por link, busca rápida e tom preferido por utilizador.

## 2. O que foi efetivamente implementado

- Tabelas `song`, `song_version` e `user_song_preference` em `src/lib/db/schema.ts`, migrations `drizzle/0002_flashy_shocker.sql` e `drizzle/0003_quick_maggott.sql` (torna `label` e `performer` opcionais).
- Listagem server-side com cache por banco via `use cache`, `cacheTag` e `cacheLife`, com invalidação imediata através das tags existentes (`invalidateOfficialSongsCache` / `invalidateExternalSongsCache`).
- Busca por título, artista principal, versão ou intérprete em `/repertorio`, com separação Oficial/Externas.
- Gestão administrativa em `/repertorio/nova` e `/repertorio/[id]`: criar música com a primeira versão apenas por link, editar dados, adicionar/editar/remover versões e eliminar música.
- `song_version.label` e `song_version.performer` são opcionais: o intérprete (quem canta/grava) e o nome da versão (ex.: Ao Vivo, Acústico) só servem para distinguir gravações adicionais.
- Tom preferido por música e por utilizador (`user_song_preference`) editável na lista, com atualização otimista e rollback em erro.
- Validação partilhada com Zod: bancos permitidos, tons musicais (sustenidos e bemóis), URLs apenas `http(s)` e limites de tamanho (email 254, nome 120, palavra-passe 128, títulos/intérpretes 160, URLs 2048, busca 160).
- Formulários com `react-hook-form` + `zodResolver`, validação `onTouched`, bordos `user-invalid` e slots de erro com altura fixa para evitar layout shift.
- Páginas dinâmicas com skeletons (`src/components/ui/skeletons.tsx`) em vez de texto de carregamento.
- Rotas administrativas e Server Actions protegidas com `requireAdmin`; preferências protegidas com `requireUser`.

## 3. Ficheiros Criados / Alterados Principais

- `src/lib/db/schema.ts`, `drizzle/0002_flashy_shocker.sql`: modelo de repertório e preferências.
- `src/lib/repertoire/policy.ts`, `types.ts`, `queries.ts`: regras, tipos, consultas e cache.
- `src/app/repertorio/actions.ts`: criar, editar, versões, eliminar e definir tom preferido.
- `src/app/repertorio/page.tsx`, `src/app/repertorio/nova/page.tsx`, `src/app/repertorio/[id]/page.tsx`: superfícies de repertório.
- `src/components/repertoire/*`: lista interativa e formulários.

## 4. Base de Dados e Migrations

- Criada a migration `drizzle/0002_flashy_shocker.sql` com `song`, `song_version` e `user_song_preference`.
- Criada a migration `drizzle/0003_quick_maggott.sql` para permitir `label` e `performer` nulos em `song_version`.

## 5. Segurança e Permissões

- Apenas `admin` cria, edita ou remove músicas e versões.
- Qualquer utilizador autenticado consulta o repertório e define o seu próprio tom preferido.
- URLs das versões são validadas no servidor e restritas a `http`/`https`.
- Preferências pessoais não entram em cache partilhado.

## 6. Dependências Adicionadas

- Nenhuma.

## 7. Testes e Verificações

Executados com:

- `pnpm typecheck`
- `pnpm lint`
- `pnpm test`
- `pnpm build`

## 8. Decisões Técnicas

- Um único modelo `song` com discriminador `bank` (`official`/`external`), mantendo bancos logicamente independentes e reutilizando as cache tags de domínio.
- Listas de músicas em cache partilhado; preferências do utilizador lidas por pedido.
- Criação de música e primeira versão feita na mesma transação.

## 9. Limitações Conhecidas e Pendências

- `user_instrument_tag` e o perfil continuam com dados de demonstração.
- Sem paginação: adequado ao volume esperado de um repertório de igreja; adicionar quando a lista crescer.

## 10. Próxima Fase

- **Fase 4 (Eventos, Setlists e Escalas)**: eventos, snapshots históricos, regras de setlist e atribuições de equipa.
