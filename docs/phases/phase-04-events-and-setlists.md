# Fase 4: Eventos, Setlists e Escalas

## 1. Objetivo da Fase

Permitir que administradores criem e geram eventos, escalem membros com atribuições reais e montem setlists com snapshots imutáveis, respeitando permissões contextuais de ministro e os limites de músicas externas.

## 2. O que foi efetivamente implementado

- CRUD administrativo de eventos com nome, data obrigatória, hora opcional, responsável e estado `draft`/`finalized`.
- Duplicação de evento sem data: abre o formulário de criação com os restantes dados preenchidos e exige nova data, alertando se já existir evento nessa data.
- Equipa por evento (`event_minister`) com atribuição real e autorização contextual `isMinister`.
- Setlist com até 10 músicas numeradas e categorias especiais Oferta, Ceia e Pós Palavra (máximo 1 cada).
- Validação de limites de músicas externas no servidor e na política partilhada, independente da ordem de adição/remoção.
- Adição de música existente com escolha da versão exata e do tom, ou criação de nova música externa num painel com abas (nunca os dois formulários ao mesmo tempo).
- Snapshots no `event_song` (título, artista, versão, intérprete, link, tom, origem, posição e categoria), preservados após alterações no registo.
- Bloqueio de músicas repetidas no mesmo setlist (por música de origem, link da versão ou título + artista).
- Reordenação de músicas numeradas por drag and drop com suporte a toque e teclado (`@dnd-kit`).
- Remoção de músicas, alteração de tom no evento e remoção de membros da equipa.
- Perfil real do utilizador com edição do próprio nome, tags de instrumentos e lista de tons preferidos.
- Pesquisa com MiniSearch e debounce em repertório, seleção de músicas para setlist e seleção de membros.
- Página `/historico` com eventos finalizados e snapshots do setlist.
- Skeletons nas páginas dinâmicas de eventos, perfil e histórico.

## 3. Ficheiros Criados e Responsabilidades

- `src/lib/events/policy.ts`: categorias, validação de datas/horas, limites do setlist, schemas Zod.
- `src/lib/events/policy.test.ts`: testes das regras de setlist, datas e schemas.
- `src/lib/events/queries.ts`: leituras de eventos, equipa, setlist, membros e dados de perfil.
- `src/lib/events/access.ts`: verificação de permissão contextual de ministro.
- `src/lib/events/types.ts`: DTOs de eventos, equipa e setlist.
- `src/lib/search/`: índice MiniSearch e hook de debounce.
- `src/app/eventos/actions.ts`: Server Actions de eventos, equipa, setlist e duplicação.
- `src/app/eventos/page.tsx`, `novo/page.tsx`, `[id]/page.tsx`, `[id]/editar/page.tsx`: superfícies de eventos.
- `src/app/perfil/actions.ts`, `src/app/perfil/page.tsx`, `src/components/profile/profile-client.tsx`: perfil real.
- `src/components/events/*`: formulários de evento, equipa, música existente, nova externa, tom e ações do setlist.
- `src/components/history/history-list.tsx`, `src/app/historico/page.tsx`: histórico finalizado.
- `src/components/ui/skeletons.tsx`: skeletons adicionais.

## 4. Ficheiros Alterados

- `src/lib/db/schema.ts`: novas tabelas `event`, `event_minister`, `event_song` e `user_instrument_tag`.
- `drizzle/0004_quiet_gabe_jones.sql`: migration aditiva das novas tabelas.
- `src/app/repertorio/actions.ts`: bloqueio de versões duplicadas por música + URL.
- `docs/*` e `README.md`: documentação da fase e regras de negócio.

## 5. Arquitetura e Fluxo

- Páginas de eventos são renderizadas no servidor com `Suspense` e dados lidos por pedido (sem cache partilhado de eventos/escalas).
- Repertório continua em cache por tags; ao criar música externa pelo setlist, a tag de músicas externas é invalidada.
- Server Actions validam com Zod, verificam `requireAdmin` ou `requireUser` + `canManageEventSetlist` e usam transações com bloqueio da linha do evento (`FOR UPDATE`) para manter limites e ordem consistentes.
- A escrita da ordem numerada usa duas fases (slots temporários e depois definitivos) para respeitar o índice único `(event_id, slot)`.

## 6. Base de Dados e Migrations

- `event`: dados administrativos e estado.
- `event_minister`: membro escalado, atribuição e `is_minister`.
- `event_song`: snapshot completo da música/versão/tom/categoria/posição.
- `user_instrument_tag`: tags pessoais de instrumentos e habilidades.
- `drizzle/0004_quiet_gabe_jones.sql`: criação aditiva; não altera nem remove dados existentes.
- Aplicar com `pnpm db:migrate`.

## 7. Regras de Negócio Implementadas

- Setlist: máximo 10 numeradas; Oferta, Ceia e Pós Palavra com máximo 1 cada.
- Externas: numeradas + Oferta somadas no máximo 1; Ceia no máximo 1; Pós Palavra no máximo 1; total máximo 3.
- Apenas administradores editam dados administrativos, equipa, estado e exclusão de eventos.
- Administradores e membros com `is_minister = true` podem editar setlist, tons e ordem nesse evento.
- Tags de instrumentos não concedem permissão de ministro.
- O tom escolhido no evento não altera a preferência pessoal do utilizador.
- Duplicação não copia a data; exige escolha de nova data e avisa se já existir evento nessa data.
- Versões duplicadas com o mesmo link na mesma música são rejeitadas.

## 8. Segurança e Permissões

- Todas as mutações verificam sessão e permissão no servidor.
- `requireAdmin` em operações administrativas; `canManageEventSetlist` em operações de setlist.
- `FOR UPDATE` no evento nas alterações do setlist para evitar corridas nos limites/ordem.
- Snapshots impedem que alterações posteriores no repertório modifiquem eventos realizados.
- Dados privados de eventos/escalas não entram em cache partilhado.

## 9. Dependências

- `minisearch`: pesquisa local rápida e com debounce, exigida pelo plano para repertório e membros.
- `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`: drag and drop acessível e tátil para reordenar o setlist.

## 10. Variáveis de Ambiente

- Nenhuma variável nova nesta fase. Mantêm-se `DATABASE_URL`, `BETTER_AUTH_*`, `BREVO_*`, `EMAIL_FROM` e restantes definidas em `.env.example`.

## 11. Testes

- `src/lib/events/policy.test.ts` (datas, horas, schema de evento e limites de setlist).
- Comandos: `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build`.

## 12. Resultados

- `pnpm test`: 8 ficheiros, 27 testes a passar.
- `pnpm typecheck`, `pnpm lint` e `pnpm build` sem erros.

## 13. Decisões Técnicas

- Os dois bancos de músicas continuam representados por `song.bank` (official/external), reutilizando o modelo e as cache tags da Fase 3.
- A reordenação usa `@dnd-kit` com sensores de rato, toque e teclado; a ordem é persistida no servidor.
- A duplicação copia os dados no servidor com base no `duplicateFromId`, sem copiar dados operacionais futuros.
- O limite de duplicação de versões compara o URL normalizado dentro da mesma música.

## 14. Limitações Conhecidas

- Não existe confirmação de presença nem gestão avançada de disponibilidade (Fase 8).
- Links públicos e notificações ficam para as Fases 5 e 6.

## 15. Pendências

- Implementar agendamento persistente e Web Push na Fase 5.
- Criar links públicos e páginas públicas de músicas na Fase 6.
- Rever testes de integração com PostgreSQL e testes em dispositivos reais nas fases seguintes.

## 16. Próxima Fase e Dependências

- **Fase 5: PWA e notificações** depende do `event_minister` (destinatários), estados de evento, `APP_TIMEZONE`, `DEFAULT_EVENT_TIME`, chaves VAPID e worker independente.
