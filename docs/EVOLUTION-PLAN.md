# Plano de Evolução

Este documento centraliza os blocos do plano de evolução para não se perderem requisitos entre sessões.

## Estado

- **Bloco A**: concluído e commitado (`9d9eccc`).
- **Bloco B**: concluído e commitado (`d32bbaa`).
- **Bloco C**: concluído (PWA offline, IndexedDB, sincronização e limpeza).
- **Bloco D**: concluído (tags, última vez cantada, preview de mídia, configurações, CSV/PDF e estatísticas).
- **Bloco E**: concluído (indisponibilidade por evento, substituição e notificações push).
- **Bloco F**: concluído (repertório em blocos expansíveis com descrições).
- **Bloco G**: concluído e dividido em commits lógicos.
- **Bloco H**: concluído (ensaios fixos/extraordinários, substituição e notificações).
- **Bloco I**: concluído (reuniões, convidados, músicas e tons).
- **Bloco J**: concluído (versões com tom, cifra e links de mídia; versões extra na criação).
- **Bloco K**: concluído (convite de membros por link reutilizável com aprovação pendente).
- **Bloco L**: concluído (avisos, dízimos/ofertas, sugestões de louvores e ensaios na home).
- **Bloco M**: concluído (identidade, SEO, temas, favicon, emails, Garage S3 e Redis TLS no Coolify/Vercel).

## Bloco A: infraestrutura, segurança e CI

Concluído: Redis com TLS e Lua atómico, fallback em memória, CSP/HSTS, hash de tokens de partilha, auditoria, retenção/RGPD, CI com cobertura, drift Drizzle, Playwright e axe.

## Bloco B: partilha pública e notificações

Concluído: QR local, ICS RFC 5545, impressão, estado `cancelled`, notificações de alteração/cancelamento/indisponibilidade, agrupamento de 2 minutos e validação no worker.

## Bloco C: PWA offline real com IndexedDB

- Service worker versionado com precache do shell e assets com hash, gerado no build.
- Cache-first para assets imutáveis; network-first para navegação com fallback `/offline`.
- Nunca cachear `/api/auth`, Server Actions, POST ou páginas de partilha.
- Limpar caches antigas no `activate`; manter push e `notificationclick`.
- IndexedDB por utilizador com snapshots de eventos, detalhe, setlist, repertório e metadados de sincronização com `lastSyncedAt`.
- Limpar dados no logout e botão “Limpar dados offline”.
- Sincronizar ao login, ao recuperar rede, ao focar e ao voltar a ficar visível.
- Sem mutações offline; formulários e ações indisponíveis com mensagem clara.
- Rota `/offline` e leituras offline com aviso de dados desatualizados.
- Testes unitários do adaptador e Playwright com `context.setOffline(true)`.

## Bloco D: repertório, administração e operações

- Tags de músicas, filtro por tags e MiniSearch com tags.
- Última vez cantada derivada por query, com data e `eventId`.
- Preview inline de YouTube e Spotify apenas ao clicar, com URLs validadas e CSP própria.
- `/admin/configuracoes` com definições não secretas e onboarding do admin.
- Exportação e importação CSV, exportação PDF por rota imprimível, rate limit e testes.
- `/admin/estatisticas` com dados agregados e cache curto.

## Bloco E: indisponibilidade por evento

- A indisponibilidade é sempre por evento: `member_unavailability(event_id, user_id)`, sem intervalos que afetam outros eventos.
- Vale para qualquer membro escalado, ministro ou não.
- O membro marca/desmarca apenas eventos em que está escalado.
- No detalhe do evento, o admin vê o aviso de indisponível e a opção de substituir por outro membro.
- Notificação `member_unavailable` aos admins ativos com push quando um evento finalizado futuro é afetado; `member_available` ao desmarcar ou substituir; cancelar se o evento for cancelado.
- Sem bloqueio automático nem sugestão automática de substituição; payload sem motivo clínico ou detalhe pessoal.

## Bloco F: polish do repertório

- Impeccable polish no repertório.
- Blocos Oficial e Externas mais expositivos, com descrições do papel de cada banco (por exemplo: Externas, fora do repertório oficial, usada em eventos).

## Bloco G: multitenancy, organizações e papéis

- Organização principal é o tenant: igreja, banda ou projeto. Detém repertório, eventos, ensaios, membros, convites, auditoria e configurações.
- Suborganização é uma organização filha da principal (Louvor, Diaconia, Kids, Mídia, etc.). Não tem admin próprio; serve para agrupar membros, eventos e etiquetas e tem módulos ativos próprios (por exemplo, Diaconia sem Repertório).
- Papéis na organização principal: `admin`, `leader`, `minister`, `member`; `admin master` global vê e gere todas as organizações e suborganizações.
- Admin só existe na organização principal e gere todas as suborganizações. Líderes podem ser associados a suborganizações.
- Banda pode ser organização principal sem suborganizações, com os seus próprios papéis e membros.
- Switcher de organização no menu quando o utilizador pertence a mais de uma, ao estilo YouTube; o admin master vê sempre o switcher e pode criar novas organizações principais em `/admin/membros`.
- Presença online: todos veem a contagem; só líderes/admins veem quem está online (implementado com heartbeat e `user_presence`).
- Permissões: cultos/eventos criados/editados por líderes/admins e ministros em rascunho (publicados só líderes/admins); reuniões e ensaios fixos só líderes/admins; ensaios extraordinários também por ministros; repertório oficial só líderes/admins; externas líderes/admins/ministros; membros comuns só veem publicado.
- Dados existentes migram para uma organização principal inicial.

## Bloco H: ensaios

- Área de ensaios no menu, com visual consistente (corrigir botão amarelo/inconsistente).
- **Ensaio Fixo**: só líderes/admins criam; fica fixo no quadro de ensaios.
- **Ensaio Extraordinário**: ministros, líderes e admins podem criar. Pode indicar que substitui temporariamente um Ensaio Fixo.
- O Ensaio Fixo substituído aparece riscado, com descrição e data do Ensaio Extraordinário, até essa data passar.
- Membros participantes dos ensaios afetados são notificados em substituição, alteração ou cancelamento, com validação no worker.

## Bloco I: reuniões, convidados, músicas e tons

- Novo tipo de evento “Reunião”, criável apenas por admins/líderes, com três subtipos: Reunião Extraordinária, Reunião Mensal e Ensaio Técnico.
- Ensaio Técnico permite até 2 músicas externas.
- Participante fixo “Convidado(a)” na equipa, sem input de nome, podendo existir escala só de convidados.
- Ao criar evento, 4 músicas numeradas por defeito, com botão para adicionar mais até 10.
- Tons menores disponíveis abaixo dos maiores.
- Convites recentes com botão de limpar, registado na auditoria.

## Bloco J: repertório, versões e mídia

- Repertório em dois blocos expansíveis (Oficial e Externas) com descrições e polish.
- Campo de música com links YouTube, YouTube Music e Spotify.
- Ao criar música, botão opcional para adicionar versões; cada clique revela mais um formulário de versão.
- Cada versão tem tom, cifra e links de mídia; pelo menos um link YouTube, YouTube Music ou Spotify é obrigatório.
- Clarificar com Impeccable o campo de cifra versus links de mídia.
- Alterações ao setlist feitas por ministros ficam pendentes de aprovação de líder/admin/master, com snapshot e aceitação/rejeição.

## Bloco K: convite de membros por link

- Link reutilizável e ilimitado para convidar membros, válido por 1 hora, revogável por admin.
- Registo pelo link cria conta pendente; o membro só entra depois de um admin confirmar.
- Convites por email continuam a entrar sem aprovação.
- Papel do link: `member`, com auditoria e rate limit.

## Bloco L: melhorias da página inicial e sugestões

- Mostrar os ensaios na página inicial, além dos avisos, dízimos/ofertas e sugestões.

- Avisos definidos por líderes/admins na página inicial.
- Dízimos e ofertas definidos pelo admin da organização: nome do método (ex.: PIX, MB Way), valor/descrição/IBAN, etc.
- Três opções padrão e botão para adicionar mais, até 10.
- Sugestões de louvores submetidas pelos membros.
- Suborganizações variadas (Diaconia, Kids, etc.) já suportadas pelo modelo do Bloco G.

## Bloco M: identidade da organização, temas e favicon

- Cada membro pode escolher um esquema completo de cores (Verde-água, Azul, Violeta, Rosa, Âmbar, Ardósia e OLED / Off-white), com variantes para modo claro e escuro, guardado localmente e aplicado a toda a aplicação antes do primeiro render.
- Opção para mudar o favicon da organização/instalação, com validação de dimensões no upload (logo até 4096 x 2048 px e proporção até 20:1; favicon quadrado até 1024 px).
- Configurar nome e logo da organização: substituem `Cântico` no shell, autenticação, emails e metadados quando o contexto é dessa organização.
- SEO dinâmico por organização: páginas públicas de eventos e músicas partilhadas usam nome, descrição, imagem/logo e Open Graph/Twitter da organização do link, não os globais do Cântico.
- Armazenamento de imagens (logo/favicon) em Garage S3-compatible no Coolify (`cantico-garage-object-storage-media.portfolioesdras.com`), com web/admin em subdomínios próprios e variáveis S3_* na Vercel; Redis do Coolify com TLS e CA configurados na Vercel (testado PING/PONG) e CA também no PostgreSQL.
