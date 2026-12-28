# Política de Segurança

## Versões suportadas

| Versão | Suporte de segurança |
| ------ | -------------------- |
| 1.1.x  | Sim                  |
| < 1.1  | Não                  |

## Reportar uma vulnerabilidade

Não abras uma issue pública para vulnerabilidades de segurança. Usa o sistema de relato privado de vulnerabilidades do GitHub:

1. Abre o repositório no GitHub.
2. Vai ao separador **Security**.
3. Seleciona **Report a vulnerability**.
4. Descreve o problema, o impacto, os passos para reproduzir e, se possível, uma correção sugerida.

Os mantenedores respondem o mais rapidamente possível e coordenam a divulgação após a correção.

Inclui no relato:

- Versão ou commit afetado.
- Componente afetado (aplicação web, worker, autenticação, CI, etc.).
- Passos para reproduzir e impacto esperado.
- Qualquer prova de conceito, sem dados reais de terceiros.

## Âmbito

São considerados âmbito deste projeto a aplicação em `src/`, o worker em `worker/`, as migrations em `drizzle/`, os workflows em `.github/workflows/` e a documentação de segurança.

Não são considerados âmbito:

- Serviços externos (Vercel, Brevo, Google, VPS/Coolify).
- Configurações de instalações privadas que não seguem `docs/ENVIRONMENT.md` e `docs/SECURITY.md`.
- Engenharia social contra membros da igreja.
- Resultados de scanners automáticos sem impacto demonstrável.

## Práticas de segurança do projeto

- Autenticação com Better Auth, apenas por convite, papéis `admin` e `user`.
- Recuperação de senha iniciada apenas por administradores; o endpoint público de pedido está desativado e o reset revoga sessões.
- Rate limiting local em memória para Server Actions e rotas da aplicação, e rate limiting do Better Auth para endpoints de autenticação.
- Server Actions revalidam sessão e autorização no servidor.
- Segredos fora do repositório com verificação em `pnpm check:secrets` e no CI.
- Cabeçalhos de segurança, validação Zod e queries parametrizadas com Drizzle.

Mais detalhes em `docs/SECURITY.md`.

## Limitação conhecida

O rate limiting da aplicação é mantido em memória por instância. Em ambientes serverless, como a Vercel, cada instância tem o seu próprio contador, pelo que o limite reduz abusos simples mas não substitui um limitador distribuído. Para instalações com maior exposição, configura um limitador partilhado (por exemplo, armazenamento secundário do Better Auth ou um serviço de rate limiting no proxy).
