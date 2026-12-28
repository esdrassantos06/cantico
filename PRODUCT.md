# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Administradores (`admin`)**: líderes ou responsáveis do ministério de louvor que planejam cultos e eventos, gerem o repertório oficial e externo, definem escalas e atribuições reais dos membros, enviam convites e gerem links públicos.
- **Membros (`user`)**: músicos, vocalistas e ministros de louvor que consultam suas escalas no celular antes e durante ensaios/cultos, configuram suas tags de instrumentos/habilidades e tons preferidos, e recebem notificações push sobre suas escalas. Quando escalados como ministros em um evento específico, podem adicionar músicas e definir os tons daquele evento.

## Product Purpose

Gerir o repertório musical, versões específicas de músicas, eventos, setlists e escalas dos ministros de louvor de uma igreja em uma Progressive Web App (PWA) mobile-first, garantindo que cada membro saiba exatamente quando está escalado, qual função desempenha e quais músicas/tons serão tocados.

## Positioning

Aplicação independente por igreja (sem multi-tenancy), open-source e pronta para fork e auto-hospedagem (Vercel + VPS com Coolify), com histórico imutável de setlists via snapshots, separação rigorosa entre repertório oficial e músicas externas, e lembretes automáticos via Web Push processados por worker dedicado.

## Operating Context

- Uso principal em smartphone (Android e iPhone via Safari/PWA instalada), em casa durante a preparação semanal, em ensaios e no palco durante o culto.
- Fluxo em duas frentes: preparação administrativa de eventos/escalas e consulta rápida pelos membros escalados.
- Instalação inicial configurada para o fuso horário `Europe/Lisbon` (configurável por instalação), com interface e notificações em português do Brasil (`pt-BR`).

## Capabilities and Constraints

- **Sem cadastro público**: acesso apenas por convite enviado por administrador (via Brevo, plano gratuito sem domínio próprio), com login por email/senha ou Google (Better Auth).
- **Permissão contextual de ministro**: ser ministro não é um papel global; tags pessoais de instrumentos não concedem permissão nem definem a escala.
- **Histórico de eventos**: página dedicada (`/historico`) acessível a todos os membros registrados (`admin` e `user`), exibindo eventos passados com snapshots imutáveis de setlist, versões, tons e equipe.
- **Dois bancos de músicas independentes**: Repertório Oficial e Músicas Externas, cada música com uma ou várias versões/gravações identificadas por link específico.
- **Regras de setlist**: até 10 músicas numeradas + categorias especiais fora da numeração (`Oferta`, `Ceia`, `Pós Palavra`, máx. 1 cada). Limite de músicas externas: numeradas + Oferta <= 1; Ceia <= 1; Pós Palavra <= 1 (máx. 3 por evento).
- **Duplicação de eventos**: copia equipe, atribuições e setlist sem copiar a data nem dados operacionais/agendamentos.
- **Notificações Web Push**: publicação de escala, lembrete 24h antes e lembrete no dia do evento, processados por worker independente na VPS com Coolify (sem timers em memória e sem GitHub Actions para cron).
- **Idioma oficial**: Português do Brasil (`pt-BR`).

## Brand Commitments

- **Nome genérico para fork**: **Cântico** (nome curto e neutro para que qualquer igreja possa fazer fork e adotar ou personalizar facilmente).
- **Sem compromissos visuais prévios**: aberto a evolução visual, mantendo prioridade absoluta em simplicidade de uso no celular, clareza e segurança.

## Evidence on Hand

- Especificação completa de produto, regras de negócio e arquitetura documentada em `docs/` e `docs/phases/phase-01-foundation.md`.
- Fundação técnica implementada na Fase 1 (Next.js 16.5.3, Drizzle ORM, PostgreSQL, manifest PWA, worker independente).
- Nenhuma captura de uso em produção ou depoimentos reais ainda (projeto em fase inicial de construção).

## Product Principles

1. **Segurança e integridade acima da conveniência**: validação no servidor, permissões contextuais verificadas no backend e snapshots históricos imutáveis.
2. **Simplicidade no celular**: o membro deve encontrar sua próxima escala, atribuição, setlist e tons em segundos.
3. **Independência para fork**: sem multi-tenancy, com configuração clara via variáveis de ambiente e documentação contínua por fase.
4. **Confiabilidade fora do navegador**: notificações e agendamentos persistidos no PostgreSQL e executados por worker dedicado.

## Accessibility & Inclusion

- Interface mobile-first com alvos táteis adequados (`>= 44px`), suporte a telas táteis para ordenação do setlist, contraste legível em tema claro e escuro, e fluxo guiado de instalação PWA/notificações pensado para usuários não técnicos.
