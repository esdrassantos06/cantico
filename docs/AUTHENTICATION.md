# Autenticação e Permissões

## Motor

- Better Auth com adaptador Drizzle/PostgreSQL (`src/lib/auth/server.ts`).
- Cliente em `src/lib/auth/client.ts`.

## Login

- Email e palavra-passe: `disableSignUp = true`; só entram contas criadas por convite ou bootstrap.
- Google OAuth: opcional, ativo quando `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` existem.
- Criar primeiro administrador: `ADMIN_EMAIL=... ADMIN_PASSWORD=... pnpm auth:create-admin`.

## Recuperação de palavra-passe

- Apenas administradores podem enviar o email de recuperação, em `/admin/membros` (botão "Recuperar palavra-passe").
- O link expira em 1 hora e abre `/redefinir?token=...`, onde o utilizador define a nova palavra-passe.
- Token e envio geridos pelo Better Auth (`requestPasswordReset`); email enviado via Brevo.
- O endpoint público `/api/auth/request-password-reset` está desativado (`disabledPaths`); só a Server Action de administrador o invoca.
- Ao redefinir a palavra-passe, todas as sessões existentes do utilizador são revogadas.
- O envio tem cooldown de 1 minuto por membro, guardado em memória por instância.

## Sessões

- `expiresIn`: 90 dias.
- `updateAge`: 30 dias.
- Cookie httpOnly gerido pelo Better Auth com plugin `nextCookies`.

## Convites

- Criados por administradores em `/admin/convites`.
- Token aleatório de 32 bytes, expiração de 7 dias e uso único.
- Envio por email via Brevo (API gratuita; verificar remetente em Senders).
- Aceite em `/convite/[token]` cria utilizador e conta de credencial na mesma transação.
- Convites pendentes podem ser revogados pelo administrador em `/admin/convites`; o link deixa de funcionar imediatamente.

## Papéis e permissões

- Papéis globais: `admin` e `user`.
- `user.role` é campo adicional do Better Auth, não editável pelo cliente.
- `requireUser` e `requireAdmin` em `src/lib/auth/session.ts`.
- Permissão contextual de ministro: `event_minister.is_minister = true` para um evento específico (`src/lib/events/access.ts`).
- Tags de instrumentos não concedem permissões.

## Proteção de rotas e ações

- `src/proxy.ts` faz verificação otimista do cookie de sessão e redireciona para `/login`.
- Todas as Server Actions revalidam sessão e papel no servidor.
- Operações administrativas exigem `requireAdmin`; edição de setlist exige administrador ou ministro autorizado no evento.

## Rate limiting

- `src/proxy.ts` limita mutações por IP em memória: 60/min por rota, 20/10 min no aceite de convite e 30/min em `/redefinir`.
- O Better Auth limita login (`/sign-in/email`, 5 pedidos/10 s), login social, reset de palavra-passe e logout; `/api/auth/*` não passa pelo limite do proxy.
- O limite é local por instância. Em serverless cada instância tem contadores próprios, por isso reduz abuso simples mas não é distribuído.

## Variáveis de ambiente

- `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `BREVO_API_KEY`, `EMAIL_FROM`.

## Convites por link (Bloco K)

- O admin cria em `/admin/convites` um link reutilizável válido por 1 hora; a base guarda apenas o hash SHA-256 do token.
- O registo em `/convite/link/[token]` cria um pedido em `pending_member` com a palavra-passe já em hash; o utilizador só é criado em `user`/`account` e adicionado a `organization_member` como `member` depois de aprovação de um admin.
- Um link revogado ou expirado devolve página de link inválido; criação e registo estão sujeitos a rate limit.
