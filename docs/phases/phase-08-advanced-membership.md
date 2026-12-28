# Fase 8: Funcionalidades Avançadas

## 1. Objetivo da Fase

Adicionar gestão avançada de membros e ministérios, agenda mensal, substituições de escala, importação em lote de músicas únicas ou playlists, tom original e cifras do CifraClub. A revisão visual com Impeccable foi deixada de fora por decisão do utilizador (outra sessão).

## 2. O que foi efetivamente implementado

- Tabelas `ministry` e `user_ministry`; `song.original_key`, `song.chords_url` e `song.chords_verified` (migration `0007_wise_runaways.sql`).
- Página `/admin/membros`: criar/remover ministérios, atribuir/remover ministérios a membros, alterar papel `admin`/`user` com proteção contra auto-demoção e remoção do último admin; lista tags de instrumentos.
- Menu de utilizador com links administrativos (Membros e Convites) para admins.
- Perfil mostra ministérios atribuídos.
- Página `/agenda` com calendário mensal, navegação entre meses, lista de eventos/escalas do utilizador (ou todos para admin) e atribuição do membro; item Agenda no AppShell.
- Substituição de membro num evento (admin) preservando atribuição/permissão contextual, com ressincronização de notificações.
- Tom original opcional ao criar/editar/importar música; usado como fallback ao adicionar ao setlist quando não há preferência pessoal e o tom está definido.
- Cifra do CifraClub opcional com estado `chordsVerified`, visível no repertório e na página pública da música.
- Importação em lote em `/repertorio/importar`:
  - YouTube aceita playlists e músicas únicas: playlists via Data API v3 (`playlistItems.list`, `part=snippet`, públicas/não listadas com `YOUTUBE_API_KEY`); músicas únicas via `watch?v=...` ou `youtu.be/...` (`videos.list`, `part=snippet`; `/shorts` é rejeitado). O artista é enriquecido pelo metadata do YouTube Music e, em vídeos UGC de canais de terceiros, procurado no catálogo pelo título (o canal fica como fallback se indisponível).
  - Spotify aceita playlists e faixas únicas: playlists via Web API `GET /v1/playlists/{id}/items` (`item` com fallback `track`, `market`) e faixas via `GET /v1/tracks/{id}`; ambos com `GET/POST` token client_credentials, artistas de `track.artists`, links com prefixo `/intl-xx/`; playlists/faixas públicas; editoriais dão 404 e privadas 403 com mensagens claras.
  - Playlists grandes são carregadas por inteiro e a lista aparece em blocos de 20 com "Mostrar mais"; a importação é enviada ao servidor em lotes de 50.
  - Modo manual `Título | Artista | URL | Tom (opcional) | Cifra (opcional)` quando não há chaves API.
  - Pré-visualização editável com verificação: campos obrigatórios, URL http(s), tom válido quando preenchido, cifra válida, duplicados na lista e duplicados já existentes no repertório (por URL ou título+artista).
  - Escolha do banco destino (Oficial ou Externas) para todas as músicas importadas; importação transacional cria música + versão `Original`.
- Documentação dos endpoints e limitações em `docs/ENVIRONMENT.md` e neste relatório.
- Homepage com próxima escala/evento real, setlist real e próximos eventos do utilizador.
- Estilo global de selects com seta espaçada da borda e espaçamento direito consistente.

## 3. Ficheiros Criados e Responsabilidades

- `src/app/admin/membros/page.tsx`, `actions.ts`, `src/lib/admin/members.ts`: gestão de membros e ministérios.
- `src/app/agenda/page.tsx`, `getAgendaEventsForRange` em `src/lib/events/queries.ts`: calendário/agenda.
- `src/lib/repertoire/import.ts` e teste: parsing de URLs, API YouTube/Spotify, análise de problemas/duplicados.
- `src/app/repertorio/import-actions.ts`, `importar/page.tsx`, `src/components/repertoire/playlist-import-client.tsx`: importação em lote com pré-visualização.
- `src/app/repertorio/actions.ts`, formulários e cliente de repertório: tom original, cifra e verificação.
- `src/app/eventos/[id]/page.tsx` e `src/app/eventos/actions.ts`: substituição de membro.
- `src/lib/db/schema.ts`, `drizzle/0007_wise_runaways.sql`.

## 4. Ficheiros Alterados

- `src/lib/repertoire/policy.ts`, `types.ts`, `queries.ts`, `import.ts`.
- `src/app/perfil/page.tsx`, `src/components/profile/profile-client.tsx`, `src/components/layout/app-shell.tsx`, `src/components/layout/user-menu.tsx`.
- `src/lib/env.ts`, `.env.example`, docs e versões 0.8.0.

## 5. Arquitetura e Fluxo

- Importação: admin escolhe banco -> analisa URL ou cola lista -> servidor obtém faixas (fetch externo) e valida contra o repertório atual -> pré-visualização editável -> confirmação valida novamente em Zod e insere em transação -> invalida cache do banco e revalida `/repertorio`.
- Ministérios: admin cria/remove e atribui por membro; guardas impedem ficar sem admin ou admin remover-se.
- Agenda: consulta SQL por intervalo mensal, filtrando por `event_minister.user_id` para membros; admin vê todos.
- Substituição: atualiza `event_minister.user_id` e sincroniza jobs de notificação (cancela pendentes do antigo membro e cria para o novo).

## 6. Base de Dados e Migrations

- `ministry` (`id`, `name` único, `created_at`).
- `user_ministry` (`user_id`, `ministry_id` PK composta, FKs cascade).
- `song.original_key` (nullable), `song.chords_url` (nullable), `song.chords_verified` (default false).
- Migration `drizzle/0007_wise_runaways.sql`: aditiva; aplicada localmente. Em produção aplicar com `pnpm db:migrate`.

## 7. Regras de Negócio

- Tom original opcional na criação/edição de música e na importação em lote.
- Selecção de música em evento usa preferência pessoal; na falta usa o tom original da música.
- Importação rejeita itens com problemas ou duplicados; escolhe-se Oficial ou Externas para o lote.
- Repetição no setlist bloqueada (música, URL ou título+artista), mantendo regras da Fase 4.
- Substituição mantém atribuição e `isMinister` e atualiza notificações.
- Cifra é opcional e tem verificação manual (`chordsVerified`).

## 8. Segurança e Permissões

- Todas as operações de membros, ministérios, importação, substituição e criação de links são `requireAdmin`.
- Guardas de integridade: não é possível o próprio admin despromover-se nem remover o último admin.
- Importação valida no servidor (Zod) e verifica duplicados na BD; não confia no cliente.
- Apenas campos públicos do catálogo são expostos nas páginas públicas.
- Chaves API (YouTube/Spotify) ficam apenas em variáveis de ambiente do servidor.

## 9. Dependências

- Nenhuma dependência nova; APIs externas via `fetch` nativo.

## 10. Variáveis de Ambiente

- `YOUTUBE_API_KEY` (opcional; playlists e vídeos públicos/não listados do YouTube).
- `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`, `SPOTIFY_MARKET` (opcional, default `PT`; playlists e faixas públicas).
- Sem chaves, o modo manual continua disponível.

## 11. Testes

- `src/lib/repertoire/import.test.ts`: parsing de URLs YouTube/Spotify e análise de problemas/duplicados.
- Suite unitária (45 testes) e integração PostgreSQL (3 testes).
- `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm test:integration`, `pnpm build`.

## 12. Resultados

- Todos os comandos passam; migration 0007 aplicada localmente.

## 13. Decisões Técnicas

- Spotify usa o endpoint atual `/items` (o antigo `/tracks` está em transição) e lê `item` com fallback `track`; limit 100 por página e `market`.
- YouTube usa `playlistItems.list` para playlists e `videos.list` para músicas únicas, com `part=snippet` e API key; playlists privadas exigiriam OAuth e ficam fora do âmbito. Shorts do YouTube não são suportados.
- Pré-visualização editável permite corrigir títulos/artistas/URLs/tons/cifras antes de gravar; a validação final é sempre repetida no servidor.
- Ministérios são tags administrativas independentes das tags de instrumentos e das permissões de ministro por evento.

## 14. Limitações Conhecidas

- Revisão visual Impeccable (polish, typeset, layout, colorize, critique, audit, animate, clarify, shape, adapt, optimize, harden, onboard, overdrive) não foi executada nesta fase, por decisão do utilizador.
- Playlists privadas do Spotify/YouTube requerem OAuth de utilizador, não implementado.
- Cifra é um link CifraClub; não há scraping nem verificação automática do conteúdo.
- Sem disponibilidade de membros/confirmação de presença (removidas do plano pelo utilizador).

## 15. Pendências

- Revisão visual completa com Impeccable em outra sessão.
- OAuth de utilizador para playlists privadas e possível verificação automática de links CifraClub.
- Testes manuais em dispositivos reais e deploy continuam da Fase 7.

## 16. Próxima Fase

- Sem próxima fase definida no plano; foco em revisão visual Impeccable, testes em produção e feedback real.
