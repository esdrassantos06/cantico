# Fase 6: Compartilhamento Público

## 1. Objetivo da Fase

Disponibilizar links públicos apenas de leitura para eventos finalizados e páginas públicas individuais de músicas, com tokens seguros, revogação imediata e sem expor dados privados.

## 2. O que foi efetivamente implementado

- Tabela `event_share` com token aleatório de 32 bytes (base64url), criador e `revoked_at`.
- Geração/rotação e revogação de link público por administradores no detalhe do evento; só permitido em eventos finalizados.
- Rota pública `/partilhar/eventos/[token]` sem autenticação, mostrando nome, data/hora, responsável, equipa com atribuições, setlist com versões/artistas/tons e links de gravação.
- Rota pública `/partilhar/musicas/[songId]` com título, artista, banco e versões com links.
- Revogação imediata: a consulta pública valida token, `revoked_at` e estado `finalized` em cada pedido; a página não usa cache partilhado.
- Acesso público permitido no `proxy` apenas para `/partilhar/*`.
- Link para a página pública da música no ecrã de edição administrativa.

## 3. Ficheiros Criados e Responsabilidades

- `src/lib/sharing/policy.ts`: geração/formato do token, regra de visibilidade pública e caminhos.
- `src/lib/sharing/queries.ts`: consultas públicas filtradas sem emails nem dados privados.
- `src/app/eventos/share-actions.ts`: criar/rotar e revogar links (admin).
- `src/app/partilhar/eventos/[token]/page.tsx`: página pública do evento.
- `src/app/partilhar/musicas/[songId]/page.tsx`: página pública da música.
- `src/lib/sharing/policy.test.ts`: testes de token e visibilidade.

## 4. Ficheiros Alterados

- `src/lib/db/schema.ts`, `drizzle/0006_magical_james_howlett.sql`: `event_share`.
- `src/lib/auth/policy.ts` e teste: `/partilhar/` como rota pública.
- `src/app/eventos/[id]/page.tsx`: gestão do link público.
- `src/app/repertorio/[id]/page.tsx`: link para página pública.
- `src/components/ui/skeletons.tsx`: skeleton de página pública.
- Docs e versões 0.6.0.

## 5. Arquitetura e Fluxo

- Admin finaliza evento -> gera token em `event_share`.
- Visitante abre `/partilhar/eventos/[token]` -> consulta valida token, estado finalizado e revogação -> devolve DTO sanitizado.
- Revogar marca `revoked_at`; o próximo pedido público já não encontra o link. Gerar novo link revoga os ativos e cria novo token.
- Página pública de música usa UUID do catálogo e mostra apenas dados autorizados.

## 6. Base de Dados e Migrations

- `event_share`: `id`, `event_id` (cascade), `token` único, `created_by` (set null), `created_at`, `revoked_at`.
- `drizzle/0006_magical_james_howlett.sql`: criação aditiva.

## 7. Regras de Negócio

- Só eventos finalizados têm link público acessível.
- Um link revogado deixa de funcionar imediatamente.
- Links públicos são somente de leitura e não permitem alterações.
- Não são expostos emails, credenciais, preferências ou inscrições push.

## 8. Segurança e Permissões

- Criação/rotação/revogação exigem `requireAdmin`.
- Tokens aleatórios criptograficamente seguros; não são usados IDs sequenciais como segurança.
- Páginas públicas não usam cache partilhado; revogação tem efeito imediato.
- DTOs públicos selecionam apenas campos autorizados (sem emails).
- `proxy` só liberta `/partilhar/*`.

## 9. Dependências

- Nenhuma nova.

## 10. Variáveis de Ambiente

- `NEXT_PUBLIC_APP_URL` para apresentar o link absoluto na área administrativa.

## 11. Testes

- `src/lib/sharing/policy.test.ts`, `src/lib/auth/policy.test.ts`; `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build`.

## 12. Resultados

- Testes, typecheck, lint e build sem erros.

## 13. Decisões Técnicas

- Um token ativo por evento; gerar novo revoga os anteriores.
- Página pública do evento verifica também o estado do evento para evitar exposição após voltar a rascunho.
- Página pública de música usa UUID do catálogo por ser identificador não sequencial e dados públicos do repertório.

## 14. Limitações Conhecidas

- Sem rate limiting dedicado nos endpoints públicos.
- Página pública de música não tem controlo individual de publicação; expõe apenas dados do catálogo.

## 15. Pendências

- Fase 7: testes de integração, dispositivos reais, auditoria e produção.

## 16. Próxima Fase e Dependências

- **Fase 7 (Testes, segurança e produção)** cobre auditoria final, testes adicionais, backups e deploy.
