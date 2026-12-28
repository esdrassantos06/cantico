# Fase 2: Autenticação e Permissões

## 1. Objetivo da Fase

Adicionar autenticação por convite, papéis `admin`/`user`, login com Google, sessões longas e proteção de rotas e ações com Better Auth.

## 2. O que foi efetivamente implementado

- Better Auth configurado com Drizzle ORM (`src/lib/auth/server.ts`), adaptador PostgreSQL e plugin `nextCookies`.
- Tabelas `user`, `session`, `account`, `verification` e `invitation` em `src/lib/db/schema.ts` e migration `drizzle/0001_soft_lifeguard.sql`.
- Papel global `role` (`admin`/`user`) no utilizador; novos utilizadores entram como `user` guardado convite com papel explícito.
- Registo público desativado com convites enviados por administradores via Brevo (`src/lib/email/brevo.ts`), com remetente verificado sem domínio próprio.
- Fluxo de aceitação de convite em `/convite/[token]` com criação direta de utilizador e conta de credencial (hash scrypt do Better Auth).
- Login por email/palavra-passe e Google em `/login`.
- Sessões com `expiresIn` de 90 dias e `updateAge` de 30 dias.
- Área administrativa `/admin/convites` com envio de convites e listagem de membros e convites recentes.
- Proteção otimista de rotas em `src/proxy.ts` e verificação real de sessão/papel em `src/lib/auth/session.ts` (`requireUser`, `requireAdmin`).
- Script `pnpm auth:create-admin` para criar o primeiro administrador da instalação.

## 3. Ficheiros Criados / Alterados Principais

- `src/lib/auth/server.ts`, `src/lib/auth/client.ts`, `src/lib/auth/session.ts`, `src/lib/auth/policy.ts`: configuração, cliente, DAL e regras puras.
- `src/lib/email/brevo.ts`: envio de convites e redefinição de palavra-passe.
- `src/proxy.ts`, `src/app/api/auth/[...all]/route.ts`: proteção de rotas e handler do Better Auth.
- `src/app/login/page.tsx`, `src/app/convite/[token]/page.tsx`, `src/app/admin/convites/page.tsx`: superfícies de autenticação e administração.
- `src/components/auth/*`: formulários de login, aceite de convite, saída e link administrativo.
- `scripts/create-admin.ts`: bootstrap do primeiro administrador.

## 4. Base de Dados e Migrations

- Criada a migration `drizzle/0001_soft_lifeguard.sql` com as tabelas de autenticação e convites.

## 5. Segurança e Permissões

- Nenhum endpoint público de registo: `emailAndPassword.disableSignUp = true`.
- OAuth só cria utilizador para emails com convite pendente válido (ou utilizador já existente), via `user.validateUserInfo`.
- Convites têm token aleatório de 32 bytes, expiram em 7 dias e são de uso único (marcação condicional no aceite).
- Palavras-passe são guardadas apenas como hash scrypt compatível com Better Auth.
- Rotas e Server Actions revalidam sessão e papel no servidor; o `proxy` faz apenas verificação otimista do cookie.

## 6. Dependências Adicionadas

- Removida a dependência `resend`; o envio de emails usa `fetch` nativo contra a API do Brevo. `better-auth` e `zod` já constavam do projeto.

## 7. Testes e Verificações

Executados com:

- `pnpm typecheck`
- `pnpm lint`
- `pnpm test`
- `pnpm build`

## 8. Decisões Técnicas

- Sessões configuradas com `expiresIn` de 90 dias e `updateAge` de 30 dias.
- O primeiro administrador é criado por script de linha de comandos, mantendo o registo público fechado.
- Aceitação de convite insere utilizador e conta de credencial na mesma transação que consome o convite.

## 9. Limitações Conhecidas e Pendências

- Página de recuperação de palavra-passe ainda não tem ecrã dedicado (o envio está preparado no Better Auth).
- Páginas internas continuam com dados de demonstração até às fases seguintes.

## 10. Próxima Fase

- **Fase 3 (Repertório Musical)**: músicas oficiais e externas, versões com links, tons preferidos e busca.
