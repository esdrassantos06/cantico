# Changelog

## [1.58.2] - 2026-12-30

### Corrigido

- Teste E2E atualizado para os campos próprios de data e hora (`dd/mm/aaaa` e `hh:mm`) e seletores acessíveis sem ambiguidade.

### Documentação

- Versão `1.58.2` em `package.json` e `worker/package.json`.
- Estado do projeto atualizado para `1.58.2`.

## [1.58.1] - 2026-12-30

### Corrigido

- Cobertura de testes reposta acima do limite global com testes dos helpers de data/hora/cor e do serviço de notificações.

### Documentação

- Versão `1.58.1` em `package.json` e `worker/package.json`.
- Estado do projeto atualizado para `1.58.1`.

## [1.58.0] - 2026-12-30

### Adicionado

- Reuniões passam a ter um sumário em blocos editoriais (`Título`, `Subtítulo`, `Parágrafo`, `Citação` e `Lista`), com reordenar e remover blocos, visível no detalhe do evento, histórico e link público.
- Notificação `event_meeting_summary` para todos os membros da organização e suborganização quando um sumário novo ou alterado é guardado.
- Migração `0038_daily_sumo.sql` adiciona `event.meeting_summary` (jsonb).

### Alterado

- `MeetingTypeField` passa a permitir apenas uma reunião entre Extraordinária e Mensal, mantendo `Ensaio Técnico` como opção adicional.

### Documentação

- Versão `1.58.0` em `package.json` e `worker/package.json`.
- Estado do projeto, regras de negócio, base de dados, notificações e `DESIGN.md` atualizados.

## [1.57.0] - 2026-12-30

### Adicionado

- Histórico de eventos separado por Eventos, Reuniões e Ensaios, com contagens por categoria e pesquisa dentro da categoria ativa.
- Eventos que combinam reunião e ensaio técnico aparecem nas duas categorias.

### Documentação

- Versão `1.57.0` em `package.json` e `worker/package.json`.
- Estado do projeto atualizado para `1.57.0`.

## [1.56.0] - 2026-12-30

### Alterado

- Checkbox, seletor de cor, campo de ficheiro e BPM passam a usar componentes próprios no estilo da aplicação em vez de controlos nativos.
- Os metadados da auditoria e o guia de instalação das notificações deixam de usar `details`/`summary` nativos e passam a ter abertura controlada com botão próprio.

### Documentação

- Versão `1.56.0` em `package.json` e `worker/package.json`.
- Estado do projeto atualizado para `1.56.0`.

## [1.55.1] - 2026-12-30

### Corrigido

- Todos os formulários desativam a validação nativa do browser, evitando mensagens e bolhas nativas ao submeter.

### Documentação

- Versão `1.55.1` em `package.json` e `worker/package.json`.
- Estado do projeto atualizado para `1.55.1`.

## [1.55.0] - 2026-12-30

### Alterado

- Datas e horas passam a usar calendário e seletor de hora próprios, no estilo da aplicação, em vez do seletor nativo do navegador.
- O calendário e o seletor de hora ajustam a posição ao espaço disponível no ecrã para não ficarem cortados.
- No calendário, clicar em `mês ano` permite escolher diretamente o mês e navegar entre anos.

### Documentação

- Versão `1.55.0` em `package.json` e `worker/package.json`.
- Estado do projeto atualizado para `1.55.0`.

## [1.54.1] - 2026-12-30

### Adicionado

- Ações globais na central de notificações para `Marcar todas como lidas` e `Marcar todas como não lidas`, além de `Limpar tudo`.
- Ações por notificação com rótulos visíveis: `Marcar como lida`/`Desmarcar como não lida` e `Apagar`.

### Documentação

- Versão `1.54.1` em `package.json` e `worker/package.json`.
- Estado do projeto atualizado para `1.54.1`.

## [1.54.0] - 2026-12-30

### Adicionado

- Central de notificações com ações por notificação para marcar como lida ou desmarcar como não lida e apagar individualmente, além de `Limpar tudo` com confirmação para remover todas as notificações recebidas do utilizador.

### Documentação

- Versão `1.54.0` em `package.json` e `worker/package.json`.
- Estado do projeto atualizado para `1.54.0`.

## [1.53.0] - 2026-12-30

### Adicionado

- Novo input partilhado para todos os campos de data e hora (eventos, ensaios, auditoria e configurações): estilo igual aos restantes campos da aplicação, formatos fixos `dd/mm/aaaa` e `hh:mm`, ícones à direita e abertura do seletor nativo.

### Documentação

- Versão `1.53.0` em `package.json` e `worker/package.json`.
- Estado do projeto atualizado para `1.53.0`.

## [1.52.0] - 2026-12-30

### Adicionado

- Painel `Adicionar música` no detalhe do evento dividido em três abas: `Oficial` (repertório oficial), `Externa` (músicas externas) e `Criar nova` (nova música externa), cada uma com pesquisa e estado vazio próprios.

### Documentação

- Versão `1.52.0` em `package.json` e `worker/package.json`.
- Estado do projeto atualizado para `1.52.0`.

## [1.51.4] - 2026-12-30

### Corrigido

- Repertório deixa de mostrar indicadores vazios `-` para tom e BPM quando a música não os tem; os badges só aparecem quando há valor.
- O resumo da música na listagem do repertório usa como fallback o tom, BPM e cifra da primeira versão, corrigindo músicas antigas cujo resumo ainda estava vazio.
- Removido o link de cifra duplicado no painel expandido do repertório: a cifra aparece em cada versão.

### Alterado

- Botão de cifra no painel de versões do repertório com o mesmo estilo das restantes ações da versão (`Ouvir aqui` e `Abrir original`), com rótulo `Abrir cifra`, ícone, área de toque de 44px e indicação de cifra verificada, na mesma linha.

### Documentação

- Versão `1.51.4` em `package.json` e `worker/package.json`.
- Estado do projeto atualizado para `1.51.4`.

## [1.51.2] - 2026-12-30

### Alterado

- O formulário `Adicionar versão` deixa de ficar inline na página de editar música: passou para um diálogo modal aberto pelo botão `Adicionar versão` no cabeçalho da secção `Versões`, com fecho por `Cancelar`/`X`, `Escape` ou clique no fundo.

### Documentação

- Versão `1.51.2` em `package.json` e `worker/package.json`.
- Estado do projeto atualizado para `1.51.2`.

## [1.51.1] - 2026-12-30

### Corrigido

- Cada versão passa a ter um único campo de tom (`Tom original`): removido o campo duplicado `Tom desta versão` dos formulários de criar música, adicionar versão e editar versão.
- Dados antigos guardados em `song_version.musical_key` continuam a ser lidos como fallback quando `original_key` está vazio; ao guardar, os dois campos ficam sincronizados para não perder tons existentes.

### Documentação

- Versão `1.51.1` em `package.json` e `worker/package.json`.
- Estado do projeto atualizado para `1.51.1`.

## [1.51.0] - 2026-12-29

### Adicionado

- Tom original e BPM passam a ser campos por versão, ao lado do tom, cifra e links de mídia. Os formulários de criar música, adicionar versão e editar versão incluem `Tom original` e `BPM` em cada versão.
- Migração `0037_orange_nitro.sql`: adiciona `song_version.original_key` e `song_version.bpm` e preenche as versões existentes com os valores que estavam guardados na música, sem perder dados antigos.

### Alterado

- `Dados da música` passa a editar apenas título, artista e banco; tom original, BPM e cifra ficam nas versões e são sincronizados com o resumo da música quando a primeira versão é criada ou editada.
- `getSongsByBank` passa a incluir os campos de cada versão (links de mídia, tons, BPM, cifra) na listagem do repertório.
- Setlist ao adicionar música usa o BPM da versão selecionada, com fallback para o BPM do resumo da música.

### Documentação

- Versão `1.51.0` em `package.json` e `worker/package.json`.
- Estado do projeto, base de dados e regras de negócio atualizados.

## [1.50.4] - 2026-12-29

### Corrigido

- Edição de música deixa de duplicar a cifra: `Dados da música` edita apenas título, artista, tom original, BPM e banco; `Link da cifra` e `Cifra verificada` ficam apenas em cada versão, incluindo a primeira. Ao editar a primeira versão, a cifra é sincronizada com o resumo da música para manter o link no cabeçalho, no repertório e nas páginas públicas.
- Músicas antigas com cifra apenas ao nível da música mostram essa cifra na primeira versão para não se perder ao editar.

### Documentação

- Versão `1.50.4` em `package.json` e `worker/package.json`.
- Estado do projeto atualizado para `1.50.4`.

## [1.50.3] - 2026-12-29

### Alterado

- Edição de versão no repertório com estado visual claro: cabeçalho `A editar versão <nome>`, selo `Em edição`, descrição de que a versão existente será substituída e botões `Guardar alterações` e `Cancelar edição`, distinguindo-a do formulário de adicionar nova versão.

### Documentação

- Versão `1.50.3` em `package.json` e `worker/package.json`.
- Estado do projeto atualizado para `1.50.3`.

## [1.50.2] - 2026-12-29

### Alterado

- Links de mídia do setlist mostram apenas o ícone da plataforma, sem o nome visível; o nome mantém-se no `aria-label` e no `title` para acessibilidade.

### Documentação

- Versão `1.50.2` em `package.json` e `worker/package.json`.
- Estado do projeto atualizado para `1.50.2`.

## [1.50.1] - 2026-12-29

### Alterado

- Links de mídia no setlist usam os ícones das plataformas: logótipos próprios para YouTube, YouTube Music e Spotify em vez de ícones genéricos.

### Documentação

- Versão `1.50.1` em `package.json` e `worker/package.json`.
- Estado do projeto atualizado para `1.50.1`.

## [1.50.0] - 2026-12-29

### Adicionado

- Link `Cifra` no setlist do detalhe do evento, no histórico e na página pública de eventos partilhados, com indicação quando a cifra está verificada.
- Todos os links de mídia disponíveis na versão selecionada são mostrados na página do evento e na página pública: YouTube, YouTube Music e Spotify aparecem em separado quando existem, com fallback para o link original.

### Corrigido

- A cifra e os links de mídia do setlist passam a ser lidos do repertório atual em vez de ficarem presos ao snapshot da música: adicionar ou alterar a cifra e os links depois de a música já estar no setlist atualiza o detalhe do evento e o link público, sem alterar o tom definido no evento nem o snapshot de título, artista e versão.

### Documentação

- Versão `1.50.0` em `package.json` e `worker/package.json`.
- Estado do projeto atualizado para `1.50.0`.

## [1.49.9] - 2026-12-29

### Corrigido

- Formulário de criação de música deixa de duplicar os campos de cifra: o link e o estado `Cifra verificada` ficam apenas na primeira versão, tal como nas restantes versões. Ao guardar, a cifra da primeira versão é copiada para o resumo da música para manter o link no cabeçalho e no repertório.
- Adicionado teste de regressão para impedir a duplicação dos campos de cifra no formulário de criação.

### Documentação

- Versão `1.49.9` em `package.json` e `worker/package.json`.
- Estado do projeto atualizado para `1.49.9`.

## [1.49.8] - 2026-12-29

### Alterado

- Tutorial de instalação PWA deixa de ter passos e ilustrações próprios do Samsung Internet: no Android fica orientado ao Chrome e, quando o utilizador está noutro navegador, mostra primeiro o passo `Abra o Cântico no Chrome` com opção de copiar o endereço. No iPhone/iPad mantém o fluxo do Safari, incluindo o passo para abrir no Safari noutros navegadores.
- Guia de administração e documentação atualizados para refletir os tutoriais de Chrome no Android e Safari no iPhone/iPad.

### Documentação

- Versão `1.49.8` em `package.json` e `worker/package.json`.
- Estado do projeto atualizado para `1.49.8`.

## [1.49.7] - 2026-12-29

### Corrigido

- Cores da aplicação deixam de ser invertidas pelo `Auto Dark Theme` do Chrome Android quando o telemóvel está no tema escuro: o `next-themes` deixa de escrever `color-scheme` inline no `<html>` e o CSS declara `color-scheme: only light` no tema claro e `color-scheme: only dark` no tema escuro, preservando as paletas próprias da aplicação em ambos os modos.

### Documentação

- Versão `1.49.7` em `package.json` e `worker/package.json`.
- Estado do projeto atualizado para `1.49.7`.

## [1.49.6] - 2026-12-29

### Corrigido

- Setlist numerado no detalhe do evento mostra a contagem sobre 4 posições por defeito, com a opção `Adicionar mais músicas (até 10)` depois de preencher as quatro; ao passar das quatro músicas, a contagem e as posições passam a refletir o limite de 10.
- Linhas de música do setlist no detalhe do evento ficam responsivas no iPhone: o título e os metadados ocupam a largura toda e as ações passam para uma linha abaixo em ecrãs pequenos, evitando títulos truncados a uma letra.

### Documentação

- Versão `1.49.6` em `package.json` e `worker/package.json`.
- Estado do projeto atualizado para `1.49.6`.

## [1.49.5] - 2026-12-29

### Alterado

- Classes Tailwind escritas com valores arbitrários passaram às formas canónicas equivalentes (`w-17`, `sm:w-19`, `max-w-52.5`, `max-w-55` e `ease-out`), sem alterar o resultado visual.

### Documentação

- Versão `1.49.5` em `package.json` e `worker/package.json`.

## [1.49.4] - 2026-12-29

### Corrigido

- Consultas da central de notificações usam `now()` do PostgreSQL em vez de `new Date()` no servidor, evitando o erro de prerender do Next.js com `cacheComponents`.

### Documentação

- Versão `1.49.4` em `package.json` e `worker/package.json`.

## [1.49.3] - 2026-12-29

### Corrigido

- Notificações e lembretes de ensaios passam a ser limitados à suborganização do ensaio: membros de outras suborganizações, como Diaconia, deixam de receber avisos de ensaios de Louvor. A validação do worker também confirma a associação à suborganização antes do envio e cancela jobs antigos indevidos.
- Navegação lateral de administração separada por ordem e grupos: `Administração` com membros, convites, estatísticas, configurações, auditoria e ajuda; `Admin master` com o painel e organizações; administradores veem `Organização` antes de `Administração`.

### Documentação

- Versão `1.49.3` em `package.json` e `worker/package.json`.

## [1.49.2] - 2026-12-29

### Adicionado

- Botão `Trocar organização` no bloco `Organização em gestão` de `/admin/membros`, com ligação à escolha de contextos.

### Documentação

- Versão `1.49.2` em `package.json` e `worker/package.json`.

## [1.49.1] - 2026-12-29

### Corrigido

- Animação de fecho dos cartões substituída por um colapso CSS estável (`Collapsible`), corrigindo o bug da configuração inicial ao concluir e os cartões recolhíveis de organizações, suborganizações, configurações de organizações e repertório.
- Removidas as animações de `height: auto` e `layout` do Motion nesses cartões, mantendo transições suaves de altura e opacidade sem saltos ou conteúdo sobreposto.
- Animações otimizadas em todo o site: o balanço contínuo do avatar fica restrito aos avatares principais (o pulse do instrumento continua em todos), removidos `backdrop-filter` decorativos de cabeçalhos, navegação, menus e diálogos, shimmer dos skeletons passa a usar `transform` em vez de `background-position` e o editor de avatar deixa de animar `filter: blur` em SVGs grandes.

### Documentação

- Versão `1.49.1` em `package.json` e `worker/package.json`.

## [1.49.0] - 2026-12-29

### Alterado

- Notificações de ensaios clarificadas na central e no push: criação usa `rehearsal_created` com título `Novo ensaio`, em vez de `Ensaio atualizado`; alteração usa `Ensaio alterado`; cancelamento inclui nome, data ou dia da semana e hora; substituição indica qual ensaio fixo foi substituído e pelo ensaio extraordinário.
- A central de notificações de ensaios resolve o nome do ensaio fixo substituído para deixar de mostrar mensagens ambíguas.

### Documentação

- Versão `1.49.0` em `package.json` e `worker/package.json`.

## [1.48.1] - 2026-12-29

### Corrigido

- Ações do contexto de suborganização na Home clarificadas: `Voltar à organização principal` para regressar ao contexto raiz e `Ver todas as organizações` para abrir a lista de contextos, eliminando a ambiguidade entre os dois botões.

### Documentação

- Versão `1.48.1` em `package.json` e `worker/package.json`.

## [1.48.0] - 2026-12-29

### Adicionado

- Central de notificações em `/notificacoes` com lista de notificações, estado lido/não lido, data, ligação ao evento/ensaio/página e ações `Marcar todas como lidas`.
- Contador de notificações por ler no sino do cabeçalho móvel e na navegação lateral de administração, mostrando o número até 9 e `+9` acima disso.
- `notification_job.read_at` e migração `0036_notification_inbox_read_at.sql`, marcando notificações antigas como lidas na migração.
- Notificação `song_suggestion_removed` para o autor quando líderes eliminam sugestões de louvores.
- Notificação `member_substituted` para o membro substituído num evento.
- Emails de pedido de adesão para líderes e administradores, de decisão de adesão para o candidato, de remoção da organização e de anonimização da conta.

### Alterado

- Em `/notificacoes`, quando o dispositivo já está instalado e com notificações configuradas, a central de notificações aparece em primeiro lugar e o bloco de instalação desaparece.
- Sem instalação/configuração, o bloco de instalação passa a ser um separador recolhível compacto e a central de notificações aparece por baixo.

### Documentação

- Versão `1.48.0` em `package.json` e `worker/package.json`.

## [1.47.0] - 2026-12-29

### Alterado

- Os `Primeiros passos` da Home são diferentes por papel: admin master vê gestão de organizações e membros; administrador vê configurações e membros; líder vê convites e criação de eventos; ministro vê escalas e repertório; membro vê eventos, repertório e agenda conforme os módulos ativos.

### Documentação

- Versão `1.47.0` em `package.json` e `worker/package.json`.

## [1.46.0] - 2026-12-29

### Alterado

- Eventos do tipo Reunião deixam de mostrar equipa, atribuições e disponibilidade; mantêm apenas o setlist, que passa a estar disponível para todas as reuniões com as regras normais de setlist.
- Ajuda de administração atualizada com a regra de reuniões sem equipa nem atribuições.

### Documentação

- Versão `1.46.0` em `package.json` e `worker/package.json`.

## [1.45.0] - 2026-12-29

### Adicionado

- Fluxo completo de notificações bidirecionais entre membros e liderança: quando um ministro propõe alterações ao setlist, administradores, líderes e admin masters recebem `setlist_review_requested`; ao aceitar ou rejeitar, o autor do pedido recebe `setlist_review_approved` ou `setlist_review_rejected`.
- Sugestões de louvores: ao enviar uma sugestão, administradores, líderes e admin masters recebem `song_suggestion_created`; quando a sugestão é adicionada ao repertório, o autor recebe `song_suggestion_added`.
- Pedidos de adesão por link: ao registar um pedido pendente, administradores, líderes e admin masters recebem `member_approval_requested`.
- `notification_job.organization_id` e migração `0035_notifications_org_and_feedback.sql` para notificações ao nível da organização.
- Novos payloads no worker para setlist, sugestões e pedidos de adesão, com verificação de autorização do destinatário.

### Documentação

- Versão `1.45.0` em `package.json` e `worker/package.json`.

## [1.44.2] - 2026-12-29

### Alterado

- O ícone de acesso ao guia de administração passa a ser um ponto de interrogação no cabeçalho, na barra lateral, no menu da conta e no cartão do papel do guia.

### Documentação

- Versão `1.44.2` em `package.json` e `worker/package.json`.

## [1.44.1] - 2026-12-29

### Corrigido

- Acesso ao guia de administração mais visível: botão de ajuda no cabeçalho móvel e no topo da barra lateral para administradores, admin masters e líderes, além dos links já existentes na navegação e no menu da conta.

### Documentação

- Versão `1.44.1` em `package.json` e `worker/package.json`.

## [1.44.0] - 2026-12-29

### Adicionado

- Página `/admin/ajuda` para administradores, admin masters e líderes, com um guia por área que explica configurações, identidade, horários, dízimos e ofertas, tags, organizações e módulos, membros e papéis, convites, eventos, repertório, ensaios, agenda, notificações, página inicial, estatísticas, auditoria e painel de admin master, com ligações diretas a cada página e resumo de permissões por papel.
- Link `Guia de administração` na navegação lateral, no menu da conta e no menu móvel para administradores, e na secção de gestão dos líderes.

### Documentação

- Versão `1.44.0` em `package.json` e `worker/package.json`.

## [1.43.0] - 2026-12-29

### Alterado

- O campo `Tipo de reunião` no formulário de evento passa a ser uma seleção múltipla em chips, permitindo misturar Reunião Extraordinária, Reunião Mensal e Ensaio Técnico no mesmo evento, com pelo menos um tipo obrigatório. `Tipo` fica por cima, a ocupar a largura disponível (`flex-1`), e `Tipo de reunião` fica por baixo.
- A lista de tipos de reunião é guardada em `event.meeting_type` como lista JSON em texto, mantendo compatibilidade com os valores únicos já existentes.
- O detalhe do evento mostra todos os tipos selecionados e o setlist de Ensaio Técnico continua disponível quando esse tipo está incluído na mistura.

### Documentação

- Versão `1.43.0` em `package.json` e `worker/package.json`.

## [1.42.0] - 2026-12-29

### Adicionado

- Secção `Primeiros passos` na página inicial, com passos adequados ao papel e aos módulos ativos do utilizador, incluindo configuração da organização para administradores, avatar, repertório, eventos ou agenda e notificações.
- No telemóvel fora do modo instalado, os primeiros passos só aparecem depois de o tour de instalação PWA ser fechado ou concluído; no computador e na app instalada aparecem logo. A secção aparece sempre que o utilizador abre a Home enquanto não a tiver ignorado, só fecha pelo botão `Ignorar`, guarda esse estado em `localStorage` e o estado é removido no logout.
- Os cartões de cada passo têm a mesma altura no telemóvel e no computador, com a descrição limitada a duas linhas.

### Documentação

- Versão `1.42.0` em `package.json` e `worker/package.json`.

## [1.41.0] - 2026-12-29

### Alterado

- O movimento de palco do avatar, com balanço em repouso e pulse do instrumento ao passar o rato ou tocar, passa a estar presente em todos os locais com avatar de músico: diretório de membros, menu da conta no computador e no telemóvel, administração de membros, lista de convites e editor de avatar, incluindo a pré-visualização e as opções de cada camada.

### Documentação

- Versão `1.41.0` em `package.json` e `worker/package.json`.

## [1.40.1] - 2026-12-29

### Corrigido

- `SelectMenu`, `RehearsalForm`, `AssignmentField` e `OrganizationCreateForm` declaram as props em interfaces nomeadas, eliminando os avisos do plugin TypeScript do Next.js sobre funções não serializáveis em ficheiros `"use client"`.

### Documentação

- Versão `1.40.1` em `package.json` e `worker/package.json`.

## [1.40.0] - 2026-12-29

### Adicionado

- O avatar do perfil próprio e o avatar no perfil de outro membro usam o mesmo movimento de palco da página inicial: o personagem balança em repouso e o instrumento pulsa ao passar o rato ou tocar, com redução para movimento reduzido.

### Documentação

- Versão `1.40.0` em `package.json` e `worker/package.json`.

## [1.39.3] - 2026-12-29

### Corrigido

- No telemóvel, a página deixa de permitir scroll horizontal e os campos de data, hora, número, seleção e ficheiro ficam limitados à largura do contentor, incluindo o horário do ensaio fixo e o horário padrão de eventos no iPhone.
- Grelhas e colunas flexíveis deixam de expandir com o conteúdo intrínseco dos campos, mantendo apenas scroll vertical no telemóvel.
- Cabeçalho público e logos passam a respeitar a largura disponível em ecrãs pequenos.

### Adicionado

- Skeletons de carregamento nas páginas offline de eventos e repertório, no estado de carregamento de `/offline`, em `/login` e em `/privacidade`, alinhados com a geometria do conteúdo final.

### Documentação

- Versão `1.39.3` em `package.json` e `worker/package.json`.

## [1.39.2] - 2026-12-29

### Alterado

- No menu da conta da barra móvel, o texto `Menu` foi substituído por uma versão maior do avatar do músico.

### Documentação

- Versão `1.39.2` em `package.json` e `worker/package.json`.

## [1.39.1] - 2026-12-29

### Corrigido

- Barba cheia e barba por fazer alinhadas com o contorno de cada rosto (redondo, oval e quadrado); a barba cheia passa a preencher bochechas e queixo em vez de ficar só no contorno.

### Documentação

- Versão `1.39.1` em `package.json` e `worker/package.json`.

## [1.39.0] - 2026-12-29

### Alterado

- O contexto ativo no cabeçalho móvel deixa de ser cortado e passa a poder quebrar linha.
- A barra de navegação móvel mostra apenas `Início`, `Repertório`, `Eventos`, `Membros` e o menu da conta; `Ensaios`, `Agenda` e `Histórico` passam para a secção `Navegação` do menu móvel.
- O avatar é guardado em cache privada para acelerar o carregamento da shell de navegação, com invalidação do layout ao atualizar o avatar.

### Documentação

- Versão `1.39.0` em `package.json` e `worker/package.json`.

## [1.38.0] - 2026-12-29

### Alterado

- No formulário de equipa do evento, marcar `Convidado(a) sem conta` limpa a seleção de membro e bloqueia a seleção de membro da organização até o convidado ser guardado ou a opção ser desmarcada.
- O formulário de equipa é reposto depois de guardar com sucesso.

### Documentação

- `AGENTS.md` atualizado para exigir a leitura da documentação relevante antes de alterar código e para detalhar as convenções de commits, issues e Pull Requests definidas em `CONTRIBUTING.md`, incluindo `pnpm format:check` e `pnpm build` nas verificações obrigatórias.
- `docs/BUSINESS-RULES.md` atualizado com o bloqueio da seleção de membro ao escolher convidado sem conta.
- Versão `1.38.0` em `package.json` e `worker/package.json`.

## [1.37.0] - 2026-12-28

### Adicionado

- Duas logos por organização: a logo pequena aparece no computador (barra lateral e cabeçalho das páginas públicas) e a logo grande aparece no telemóvel (cabeçalho da aplicação e das páginas públicas), com fallback entre ambas quando só uma está definida.
- Inversão de cores independente para a logo pequena e para a logo grande (nunca, só no tema escuro, só no tema claro ou em ambos), com pré-visualização e escolha dentro do cartão de cada logo em `/admin/configuracoes`.
- Opção `Ocultar nome no cabeçalho` para mostrar apenas a logo no cabeçalho da aplicação e das páginas públicas, mantendo o nome nos títulos, emails e metadados.
- Migrações `0033_organization_logo_large.sql` e `0034_organization_hide_brand_name.sql`.
- Nova etapa `Rosto` no editor de avatar com barba e bigode (sem pelos, barba por fazer, barba cheia, barba feita, bigode, bigodão, cavanhaque e bigode, só cavanhaque) e maquilhagem (sem maquilhagem, look natural, batom, batom vermelho, delineado, batom e delineado), incluída no rascunho, no sorteio e na descrição do avatar.

### Alterado

- O favicon passa a ser usado apenas como favicon do separador e dos ícones de metadados, deixando de substituir a logo quando não existe imagem própria; sem logo, o cabeçalho usa o símbolo padrão do Cântico.
- Os metadados públicos e os emails usam a logo grande quando existe, com fallback para a logo pequena.
- A pré-visualização das opções na etapa `Chapéu` volta a mostrar cada chapéu escolhido em vez de o esconder.
- O campo `Horário padrão de novos eventos` em `/admin/configuracoes` passa a respeitar a largura do contentor no telemóvel, sem sair do ecrã.
- O estado das notificações push em `/admin/configuracoes` passa a refletir a chave pública configurada na app, com nota de que o envio é configurado no worker, em vez de aparecer como não configurado por a chave privada viver no Coolify.
- Versão `1.37.0` em `package.json` e `worker/package.json`.

### Documentação

- Regras de negócio, arquitetura, base de dados, segurança, testes, design, estado do projeto e README atualizados para as duas logos, inversão independente e opção de ocultar o nome.

## [1.36.0] - 2026-12-28

### Adicionado

- Avatar de músico em SVG, em camadas, com cabeça, tom de pele, olhar, 15 cortes de cabelo (incluindo Chanel, Ondulado, Parte ao lado, Afro, Tranças, Moicano e Pixie), chapéu, acessórios, roupa, calçado e instrumento (microfone, baquetas, violão, guitarra, baixo, teclado e cajón), com cores configuráveis.
- Editor de avatar em `/perfil/avatar` com pré-visualização em tempo real e maior no desktop, sete passos pela ordem Cabeça, Cabelo, Chapéu, Acessórios, Roupa, Ténis e Instrumento, grelha adaptativa de opções com mini avatares isolados da camada em edição, cores com check dentro da amostra, `Surpreender-me`, `Repor padrão` e guardar com validação no servidor. Ao scrollar no telemóvel, a pré-visualização aparece ampliada no canto inferior direito.
- Avatar visível no menu lateral, no botão de conta móvel, na página inicial, no perfil e no diretório de membros.
- Nova secção `/membros` na navegação, depois de Histórico, com os membros do ministério ativo, avatares, papéis, instrumentos e ligação a `/membros/[id]`; o perfil de membro mostra avatar, ministério, papel, data de adesão e instrumentos, sem expor o email.
- Tabela `user_avatar` e migração `0028_user_avatar.sql`; a exportação de dados pessoais inclui agora o avatar.
- Overdrive `Palco vivo` no editor de avatar: transições em spring entre camadas, brilho de palco que segue a cor do instrumento, animação curta do instrumento ao escolher, `Surpreender-me` com shuffle e morph do avatar do editor para o perfil ao guardar, com fallback para `prefers-reduced-motion`.
- Rascunho local do avatar por utilizador: alterações não guardadas em `/perfil/avatar` sobrevivem a recarregamentos, com aviso de restauro e ação `Descartar rascunho`; o rascunho é limpo ao guardar, descartar, voltar ao avatar guardado ou terminar sessão.
- Linha de etapas conectada no editor de avatar em vez de números 1 a 7: cada nó e o segmento seguinte só recebem cor quando uma opção dessa etapa é escolhida, com animação de preenchimento; as etapas escolhidas ficam guardadas no rascunho.
- Passagem de copy com `clarify` nas páginas principais: descrições mais curtas, estados vazios com próxima ação, rótulos de ação específicos, mensagens de erro com recuperação e terminologia consistente (por exemplo `Pesquisar`, `A entrar...`, `Exportar CSV`, `Nova música` e `Convites e adesões`). Na nova suborganização, `Outro` passa a `Outro ministério`, `Equipa` passa a `Pessoas`, os selects ganham rótulos visíveis e uma nota explica que o tipo define as ferramentas e o ícone é visual.
- Inversão de cores da logo por tema em `/admin/configuracoes` (nunca, só no tema escuro, só no tema claro ou em ambos), com pré-visualização nos dois temas; aplicada na navegação e nas páginas públicas, guardada em `organization.logo_invert_theme` e migração `0029_organization_logo_invert.sql`.
- Descrição curta opcional no perfil, com máximo de 100 caracteres, guardada em `user.bio` e migração `0030_user_bio.sql`; aparece na página inicial, no diretório e no perfil de membro, e é incluída na exportação de dados pessoais.
- Botão `Nova organização` com diálogo modal para o formulário de criação em `/admin/organizacoes`, `/admin/membros` e `/admin/master`, em vez do formulário sempre visível.
- Tipo de ministério explícito por suborganização (`worship`, `diaconate`, `kids` ou `other`), configurável em `/admin/membros` e `/admin/organizacoes`, com migração `0031_organization_ministry_type.sql`; o contexto de Louvor deixa de depender do nome.
- Ícone de ministério selecionável entre nove presets (música, coração, crianças, equipa, ensino, voz, brilho, apoio e igreja), usado na página inicial e nas configurações, com migração `0032_organization_ministry_icon.sql`.
- Versão `1.36.0` em `package.json` e `worker/package.json`.

### Alterado

- Home da organização principal simplificada como hub de contextos: nome e chip `Organização principal`, instrução para escolher o ministério, lista de suborganizações com descrição do que incluem, botão `Abrir contexto`, atalhos da organização e grupo separado para aviso, dízimos e ofertas e presença online.
- Ensaios e sugestões de louvores deixam de aparecer na organização principal e nas restantes suborganizações: só são mostrados e carregados no contexto da suborganização de Louvor, com a navegação, a rota `/ensaios`, as ações de sugestões e os participantes de ensaios extraordinários limitados a esse contexto.
- Copy da home clarificada para administradores e admin master, incluindo estados vazios de ensaios e sugestões e a indicação de onde cada ferramenta vive.
- Metadados de todas as páginas autenticadas passam a ser gerados por pedido com o nome, logo e favicon da organização ativa, incluindo título, Open Graph e Twitter; a rota `/admin/configuracoes` mostra, por exemplo, `Configurações · <organização>`.
- O cartão de avatar da homepage deixa de mostrar o resumo de roupa e mostra o nome e a descrição curta do perfil.
- O personagem do avatar da homepage ganha movimento contínuo e suave, com balanço em repouso e pulse do instrumento ao passar o rato ou tocar; o fundo circular, os brilhos e a sombra ficam parados e, com movimento reduzido, o avatar fica estático.

### Corrigido

- Avatar: o chapéu de pescador cobre toda a cabeça sem tapar os olhos; o corte máquina sobe o suficiente nos formatos oval e quadrado; o pixie fica dentro do contorno da cabeça; o rabo de cavalo sobe e liga-se ao cabelo junto ao elástico; Chanel, Ondulado e Comprido fecham atrás do tronco em vez de ficarem em duas mechas laterais; o colar desce para a camisa; as alças das sandálias ficam alinhadas com os pés; o teclado, as baquetas e o microfone deixam de duplicar mãos, e as baquetas ficam à altura das mãos.
- A aba de conta no menu móvel tem o mesmo tamanho e tamanho de letra das restantes abas, e o botão fecha ao segundo toque em vez de reabrir.
- O menu de conta móvel respeita as áreas seguras superior e inferior do iPhone, deixando de se sobrepor à barra de estado.
- Os atalhos da organização têm respiro vertical no contentor de scroll, deixando de cortar a borda no hover.
- Em desenvolvimento o service worker deixa de ser registado e os registos e caches `cantico-*` existentes são limpos, evitando servir CSS/JS antigos em cache e ter de fazer hard refresh para o tema escolhido aparecer. A gravação do esquema de cores no `localStorage` passa a ser imediata antes da View Transition.
- A sugestão de louvores deixa de aparecer na página inicial quando é adicionada ao repertório: o formulário de nova música transporta o identificador da sugestão e a criação da música apaga-a na mesma transação, com registo de auditoria. O autor de uma sugestão pode apagá-la, além de líderes e admins.
- As listas de membros em `/admin/membros` e `/admin/convites` passam a mostrar o avatar SVG de cada utilizador em vez das iniciais.
- No telemóvel o cabeçalho deixa de repetir o nome da organização por baixo da marca quando coincide, e a barra lateral deixa de mostrar o contexto duplicado por baixo de `Navegação`; o contexto só aparece quando acrescenta informação, como numa suborganização. Os campos do formulário de nova suborganização ficam alinhados.
- A lista de membros e as configurações de organizações usam animações de expansão, troca de contexto e cartões com ícones de ministério, mantendo a leitura simples e o respeito por movimento reduzido.

### Documentação

- Regras de negócio, segurança, arquitetura, base de dados, testes, design, política de privacidade, README e estado do projeto atualizados para avatares e diretório de membros.

## [1.35.0] - 2026-12-28

### Adicionado

- O painel Admin master permite mostrar ou ocultar o próprio admin master como membro em cada organização principal. Mostrar cria a associação de admin na organização; ocultar remove apenas a associação à organização principal, mantendo o acesso global e as associações às suborganizações.
- Versão `1.35.0` em `package.json` e `worker/package.json`.

## [1.34.1] - 2026-12-28

### Corrigido

- Admins e admin masters aparecem na lista de membros da organização principal e podem ser associados a suborganizações como o Louvor.
- A lista de membros deixa de esconder o papel de admin master e passa a permitir adicionar e remover esses membros nas suborganizações.
- Versão `1.34.1` em `package.json` e `worker/package.json`.

## [1.34.0] - 2026-12-28

### Adicionado

- Aprovação de alterações ao setlist: edições feitas por ministros (adicionar, remover, alterar tom ou reordenar) ficam pendentes até um líder, admin ou admin master aceitar ou rejeitar; rejeitar repõe o snapshot anterior e aprovar notifica os participantes.
- Nova tabela `event_setlist_review` e migração `0027_event_setlist_review.sql`.
- Líderes podem criar, revogar, aprovar e rejeitar convites por email ou link, com acesso em `/admin/convites` e na navegação; apenas admins e master podem convidar administradores.
- Versão `1.34.0` em `package.json` e `worker/package.json`.

## [1.33.2] - 2026-12-28

### Corrigido

- Favicon da organização sincroniza todos os links de icon e apple-touch-icon e atualiza também o icon de marca quando não existe logo próprio, incluindo nas páginas públicas.
- Metadados das páginas autenticadas usam o nome da organização no título, Open Graph, Twitter e appleWebApp; páginas públicas com marca própria usam título absoluto com o nome da organização.
- Botão de tema claro/escuro mantém-se visível na sidebar e no cabeçalho móvel mesmo com nomes de organização longos.
- Upload de logo aceita wordmarks largos até 4096 x 2048 px e proporção 20:1; logo maior no telemóvel e mais compacta no desktop.
- AGENTS.md passa a exigir versão e data no changelog ao abrir PR, sem `[Não lançado]`.
- Versão `1.33.2` em `package.json` e `worker/package.json`.

## [1.33.1] - 2026-12-28

### Alterado

- Bloco final de qualidade: Prettier configurado com `.prettierrc.json` e `.prettierignore`, `eslint-config-prettier` para evitar conflitos, scripts `format`, `format:check` e `lint:fix`, ESLint em modo estrito com `--max-warnings=0` e ignorar pastas geradas como `coverage`, `.vitest` e `graphify-out`.
- Código, documentação e configuração formatados com Prettier; CI passa a validar `pnpm format:check`.
- Versão `1.33.1` em `package.json` e `worker/package.json`.

## [1.33.0] - 2026-12-28

### Adicionado

- Overdrive na home principal, home de suborganizações e perfil: entrada com spring, ações rápidas por módulos, presença online com pulso animado, transições de vista ao mudar de tema e de contexto, estado de abertura por suborganização e transição partilhada do palco principal.
- Perfil com navegação rápida por secções, guardar nome otimista com estado `Guardado`, contagem de instrumentos selecionados e animação tátil nas tags; seletor de tema com View Transitions e cartões com spring.
- Versão `1.33.0` em `package.json` e `worker/package.json`.

### Documentação

- README atualizado com multiorganização, funcionalidades atuais, Garage S3, Redis, worker, temas e política de privacidade.
- Política de privacidade em `/privacidade` atualizada com presença online, sugestões de louvores, identidade da organização, armazenamento S3-compatible, dados locais/offline e exportação pessoal alargada a sugestões e última presença.
- Documentos de regras de negócio, segurança, arquitetura, infraestrutura, deploy, ambiente, base de dados e estado do projeto alinhados com a implementação atual.
- Versão `1.32.1` em `package.json` e `worker/package.json`.

### Adicionado

- Novo esquema de cores `OLED / Off-white`: modo escuro com fundo preto absoluto (`#000000`) e tinta branco suave, modo claro com fundo off-white quente; incluído no seletor de temas com pré-visualização dos dois modos. Versão `1.32.0`.

### Adicionado

- Painel de admin master melhorado: resumo no cabeçalho, lista de organizações com pesquisa quando existem mais de quatro, total de membros incluindo suborganizações, nomes das suborganizações, módulos ativos, indicação do contexto atual, atalho para configurações e botão para abrir o contexto de outra organização.
- Ligação direta `/admin/organizacoes?organizacao=<id>` abre automaticamente as configurações da organização escolhida; administradores globais identificados com chip `Você`; criação de nova organização movida para o fim do painel com atalho no cabeçalho.
- Versão `1.31.0` em `package.json` e `worker/package.json`.

### Corrigido

- Seletor de esquema de cores unificado: escolher um tema aplica-se imediatamente ao modo claro e ao modo escuro, com pré-visualização dos dois modos em cada cartão; deixa de ser necessário escolher separadamente em cada modo. Versão `1.30.4`.

### Corrigido

- Dízimos e ofertas exigem método e dados em cada opção; opções incompletas não são guardadas nem aparecem na página inicial. O formulário desativa o guardar e explica o que falta preencher. Versão `1.30.3`.

### Corrigido

- Metadados das sugestões separados: "Sugerida por" fica numa linha e "Ouvir ligação" noutra no telemóvel, com maior espaçamento e ícone de ligação externa no desktop. Versão `1.30.2`.

### Alterado

- Sugestões de louvores polidas e clarificadas: estado vazio explícito, títulos e artistas sem truncagem, data semântica, contagem clara das mais recentes, ações de administração com verbos consistentes (`Apagar sugestão`/`Apagar todas`) e confirmações que explicam a consequência para toda a organização.
- Formulário de nova música a partir de sugestão explica que os dados foram pré-preenchidos e pede confirmação do artista, banco e link de mídia; botões de BPM com cursor e foco consistentes.
- Versão `1.30.1` em `package.json` e `worker/package.json`.

### Adicionado

- Gestão de sugestões para líderes/admins: apagar uma sugestão com confirmação, limpar todas as sugestões da organização e lista com contagem total, limite de 50 recentes e scroll interno para não estender a home.
- O botão de adicionar sugestão ao repertório deteta automaticamente links do YouTube, YouTube Music e Spotify e pré-preenche o campo de mídia correspondente; outros domínios são ignorados e o campo fica para preencher manualmente.
- Versão `1.30.0` em `package.json` e `worker/package.json`.

### Corrigido

- Campo de BPM com controlo de incremento/decremento integrado no próprio campo, com separador visual, área de toque de 44px e estados de hover, foco e erro alinhados com os restantes inputs. Versão `1.29.2`.

### Corrigido

- O menu da conta mantém as secções de administração e admin master, em paralelo com as ligações na navegação da organização. Versão `1.29.1`.

### Adicionado

- Sugestões de louvores passam a ter o botão `Adicionar ao repertório` para líderes/admins, que abre o formulário de nova música pré-preenchido com título, artista e link de mídia (YouTube, YouTube Music ou Spotify), com o banco externo selecionado por defeito.
- Versão `1.29.0` em `package.json` e `worker/package.json`.

### Adicionado

- Esquemas completos de tema para modo claro e modo escuro: Verde-água, Azul, Violeta, Rosa, Âmbar e Ardósia, com paleta completa (fundo, cartões, superfícies, texto, bordas, sidebar e cores semânticas) aplicada antes do primeiro render e guardada localmente; as cores antigas são migradas para o esquema mais próximo.
- Validação das dimensões da logo e do favicon no upload: logo entre 32 e 2000 px e proporção até 4:1; favicon quadrado entre 16 e 1024 px; limite de 1 MB alinhado com o texto do formulário.
- Ligações de administração adicionadas também à navegação da organização para admins e master, visíveis apenas fora de suborganizações, mantendo-se no menu da conta em todos os contextos.
- Versão `1.28.0` em `package.json` e `worker/package.json`.

### Alterado

- Campos de data, hora, número, cor, ficheiro e checkbox passam a usar componentes padronizados (`FormDateField`/`DateField`, `FormTimeField`/`TimeField`, `FormNumberField`/`NumberField`, `ColorField`, `FileField`, `Checkbox`) com altura de toque de 44px, ícones consistentes, `inputMode` numérico e botões de incremento/decremento no BPM.
- Textareas de formulários passam a partilhar `textareaClassName` com o mesmo estilo dos restantes campos.
- Versão `1.27.0` em `package.json` e `worker/package.json`.

### Adicionado

- Presença online (`user_presence` + heartbeat): todos os membros veem a contagem de membros online da organização; líderes/admins veem também os nomes. Heartbeat a cada 45 segundos enquanto a página está visível.
- Bloco M marcado como concluído: Garage S3 configurado no Coolify com subdomínios próprios, credenciais na Vercel e Redis TLS do Coolify testado com CA configurado também para PostgreSQL.
- Versão `1.26.0` em `package.json` e `worker/package.json`.

### Alterado

- Upload de logo/favicon limitado a 1 MB e remoção do objeto antigo no R2 ao substituir ou remover, para manter o armazenamento previsível. Versão `1.25.1`.

### Adicionado (Bloco M: identidade da organização, temas e favicon)

- Identidade da organização: `organization.logo_url` e `organization.favicon_url`, nome da organização a substituir o `Cântico` na navegação, cabeçalho público, rodapé, metadados e templates de email; favicon aplicado dinamicamente no contexto ativo.
- Upload de logo/favicon em `/admin/configuracoes` para armazenamento S3-compatible (Garage no Coolify, com suporte genérico a R2/MinIO via `S3_*`), servido por `/api/media/[...key]` com cache; validação de tipo/tamanho, remoção do objeto antigo, auditoria e mensagem clara quando não configurado.
- SEO dinâmico por organização nos links públicos de eventos e músicas: nome, descrição, logo, favicon, Open Graph e Twitter da organização do link; locale PT-PT e Open Graph `pt_PT`.
- Temas por utilizador: presets e cor principal personalizável para modo claro e escuro, guardada localmente (`localStorage`), aplicada antes do primeiro render e reativa às mudanças de tema.
- Templates de email atualizados para usar nome/logo da organização; assunto/palavras e conteúdo em PT-PT.
- Documentação de R2 e Redis (`rediss://`/`REDIS_TLS_CA`) em `.env.example` e `docs/ENVIRONMENT.md`.
- Versão `1.25.0` em `package.json` e `worker/package.json`.

### Alterado

- Textos unificados em português europeu (PT-PT): `palavra-passe`, `guardar`, `eliminar`, `equipa`, `telemóvel`, `registar`, `ecrã`, `aceder`, `partilhar` e `ficheiro` substituem formas PT-BR em interface, emails, notificações, erros, testes e documentação.
- Documentação de internacionalização adicionada em `docs/I18N.md` e referenciada no README, com plano para inglês futuro via `next-intl`.
- Versão `1.24.0` em `package.json` e `worker/package.json`.

### Adicionado (Bloco L: página inicial e sugestões)

- Aviso configurável por líderes/admins diretamente na página inicial, visível a toda a organização e guardado em `installation_setting`.
- Dízimos e ofertas configuráveis pelo admin em `/admin/configuracoes`: três opções padrão (PIX, Transferência bancária, Oferta presencial), edição de método/detalhes e até 10 opções.
- Sugestões de louvores submetidas por membros na home (título, artista, link e nota), listadas recentemente com autor e data.
- Ensaios fixos e extraordinários mostrados na página inicial com estado de substituição e ligação ao quadro de ensaios.
- Tabela `song_suggestion` e migração `0024_home_community.sql`.
- Planeamento do Bloco M atualizado com object storage para logo/favicon e configuração de Redis no Coolify/Vercel.
- Versão `1.23.0` em `package.json` e `worker/package.json`.

### Alterado

- Nomes do menu da conta clarificados: `Organização e módulos`, `Convites e adesões`, `Estatísticas da organização`, `Configurações da organização`, `Painel do admin master` e `Gerir todas as organizações`. Versão `1.22.1`.
- Link de convite deixa de ser mostrado após revogação, expiração ou remoção da lista de links ativos. Versão `1.22.2`.

### Adicionado (Bloco K: convite de membros por link)

- Tabelas `invite_link` (token guardado apenas como hash SHA-256, expiração de 1 hora e revogação) e `pending_member` (registo pendente com nome, email e hash da palavra-passe).
- `/admin/convites` com secção “Convidar por link”: criar link reutilizável e ilimitado, copiar uma única vez, listar links ativos e revogar com confirmação; pedidos pendentes com aprovar/rejeitar.
- Rota pública `/convite/link/[token]`: registo com nome, email e palavra-passe cria conta pendente, sem acesso até aprovação de admin; aprovação cria utilizador, conta credencial e membro com papel `member`.
- Convites por email mantêm entrada imediata.
- Rate limit na criação e no registo por link; auditoria de criação/revogação/aprovação/rejeição.
- Bloco M atualizado no plano com identidade da organização (nome/logo), substituição de `Cântico` e SEO/Open Graph dinâmico por organização em links públicos.
- Versão `1.22.0` em `package.json` e `worker/package.json`.

### Alterado

- Rota `/repertorio/importar` polida e clarificada: seletor de banco com explicação do destino, painel de ajuda do modo `Colar lista` com ordem dos campos, exemplo copiável, texto monoespaçado, contador visual e botão para limpar lista.
- Tabs segmentados ajustados para ecrãs pequenos (padding responsivo) e alvos de toque mantidos.
- Versão `1.21.0` em `package.json` e `worker/package.json`.

### Alterado

- Nav bar polida: sidebar desktop com contexto da organização em chip, itens com ícone em contentor próprio, foco visível e transições; cabeçalho móvel com contexto ativo; bottom nav com pill, labels truncadas e alvo de toque consistente com o menu da conta (agora com label `Menu` e iniciais).
- Versão `1.20.0` em `package.json` e `worker/package.json`.

### Alterado

- Todos os selects nativos do repertório, eventos, ensaios, administração, convites e importação foram substituídos pelo `SelectMenu` customizado, com integração em formulários (React Hook Form e FormData), estados de erro e acessibilidade.
- Menus padronizados com estilos partilhados (`MENU_POPUP_CLASS`, `MENU_ITEM_CLASS`, `MENU_SECTION_LABEL_CLASS`) no menu da conta, switcher de organização e selects; bottom sheet mobile mantém altura de toque e legibilidade.
- Versão `1.19.0` em `package.json` e `worker/package.json`.
- Corrigido alinhamento dos itens do menu da conta: ícones e texto voltam a ficar alinhados à esquerda. Versão `1.19.1`.
- Botão `Sair` do menu da conta igualado ao tamanho dos restantes itens. Versão `1.19.2`.
- Adicionado espaçamento antes dos títulos de secção do menu da conta, incluindo `Admin master`. Versão `1.19.3`.

### Adicionado

- Repertório com painel de filtros expansível: tags, tom, última vez cantada (nunca, 30 dias, 90 dias, último ano) e ordenação por título ou última utilização, com contagem de filtros ativos e limpeza.
- Versão `1.18.0` em `package.json` e `worker/package.json`.
- Nome da versão passa a ser obrigatório ao adicionar novas versões (incluindo versões extra na criação) e ao editar versões que não são a original. Versão `1.18.1`.
- Selects do repertório (filtros, ordenação e tom preferido) passam a usar o `SelectMenu` customizado. Versão `1.18.2`.

### Adicionado (Bloco J: repertório, versões e mídia)

- Cada versão de música tem campos próprios de links de mídia (`youtube_url`, `youtube_music_url`, `spotify_url`), tom (`musical_key`), cifra (`chords_url`) e `chords_verified`, com pelo menos um link YouTube, YouTube Music ou Spotify obrigatório.
- Formulários de criar música, adicionar versão e editar versão atualizados com os novos campos e texto a separar cifra de links de mídia.
- Criação de música permite adicionar versões extra opcionais, cada clique revelando mais um formulário de versão; todas são guardadas com os seus próprios dados.
- Links antigos migrados automaticamente para o campo de mídia correspondente (YouTube/YouTube Music/Spotify).
- Versões no repertório e na página pública mostram o tom e a cifra próprios.
- Bloco L atualizado no plano para incluir a mostra de ensaios na home.
- Versões `package.json`/`worker/package.json` atualizadas para `1.17.0`.

### Adicionado (Bloco I: reuniões, convidados, músicas e tons)

- Novo tipo de evento `Reunião` (`event_type=meeting`) com subtipos Reunião Extraordinária, Reunião Mensal e Ensaio Técnico, selecionável no formulário de evento.
- Ensaio Técnico aceita apenas músicas externas, com máximo de 2; as outras reuniões não aceitam setlist.
- Participante fixo `Convidado(a)` na equipa (`event_minister.is_guest`, `user_id` opcional), sem conta nem nome, podendo existir escala só de convidados.
- 4 posições numeradas mostradas por defeito no setlist vazio do evento, com adição até 10 pelo painel existente.
- Tons menores adicionados à lista de tons disponíveis, depois dos maiores.
- Botão `Limpar convites` em `/admin/convites` com confirmação e registo de auditoria.
- Migração `drizzle/0021_meetings_and_guests.sql`, versão `1.16.0` em `package.json` e `worker/package.json`.
- Ensaios extraordinários voltam a permitir selecionar membros a notificar; se ficar vazio, notifica todos os membros da organização. Lembretes e notificações de ensaios fixos vão apenas para membros escalados em eventos no dia correspondente (próximas 8 ocorrências), com fallback para todos se não houver escala. Versão `1.16.3`.
- Notificações de ensaio completas: além de substituição, alteração e cancelamento, foi adicionado `rehearsal_reminder_24h` um dia antes para ensaios extraordinários e para as próximas 8 ocorrências de ensaios fixos; o extraordinário notifica ao ser criado/alterado e remove o lembrete do fixo substituído nessa data. Validação no worker mantém a pertença à organização. Versão `1.16.2`.
- Ensaios simplificados: removida a escolha manual de participantes; os ensaios são definidos por dia/hora e os extraordinários podem substituir fixos, com edição e cancelamento. Notificações de ensaio vão para os membros da organização, validadas no worker. Versão `1.16.1`.

### Adicionado (Bloco H: ensaios)

- Novo módulo `rehearsals` (`Ensaios`) no menu e nas configurações de módulos por organização; migração ativa-o nas organizações existentes.
- Tabelas `rehearsal` e `rehearsal_participant`: ensaios fixos semanais (`weekday`, `start_time`) e extraordinários com data (`date`), descrição, participantes e ligação opcional `replaces_rehearsal_id`.
- Página `/ensaios` com quadro de ensaios fixos, próximos extraordinários, participantes, edição inline e cancelamento com dialog de confirmação.
- Ensaios fixos só criados/editados por líderes e administradores; extraordinários também por ministros.
- Ensaio fixo substituído por um extraordinário futuro aparece riscado com o nome, descrição, data e hora do extraordinário até essa data passar.
- Notificações push `rehearsal_replaced`, `rehearsal_updated` e `rehearsal_cancelled` para participantes dos ensaios afetados (incluindo participantes do fixo substituído), com validação no worker e deep link `/ensaios`.
- `notification_job` e `notification_log` passam a suportar `rehearsal_id` com `event_id` opcional.
- Testes de payload de ensaios no worker.
- Versões de `package.json` e `worker/package.json` atualizadas para 1.15.0.

### Adicionado (Bloco F: polish do repertório)

- Repertório reorganizado em dois blocos expansíveis, `Repertório Oficial` e `Músicas Externas`, cada um com ícone, contagem e descrição do papel do banco.
- Pesquisa e filtro por tags aplicados aos dois bancos em simultâneo, com contagem filtrada visível em cada cabeçalho e botão `Limpar filtros`.
- Paginação independente por banco, estados vazios próprios (sem músicas ou sem resultados) e ações de adicionar/editar.
- Versões do repertório sem link externo duplicado quando há preview inline, mantendo fallback para links não suportados.
- Teste de renderização dos blocos expansíveis.
- Versões de `package.json` e `worker/package.json` atualizadas para 1.14.0.

### Adicionado

- Instrumentos e funções da equipa aceitam seleção múltipla das tags (`Bateria`, `Baixo`, `Teclado`, `Guitarra`, `Violão`, `Vocal`, `Backing vocal`) com `Outro instrumento` para texto personalizado, guardando combinações como `Violão e Vocal`. Valores antigos são interpretados automaticamente nas tags correspondentes.
- Bloco de equipa e atribuições clarificado: lista com instruções, formulário de membro com pré-preenchimento ao escolher alguém já escalado, botão dinâmico adicionar/atualizar e formulário de substituição com campos rotulados e explicação do que é preservado.
- Prop do diálogo do tour de instalação renomeada para `onCloseAction` para ser aceite como Server Action pelo verificador de tipos do Next.js.
- Versões de `package.json` e `worker/package.json` atualizadas para 1.13.2.

### Adicionado

- Campo de instrumento na equipa do evento com seleção entre as tags de instrumentos/habilidades (`Bateria`, `Baixo`, `Teclado`, `Guitarra`, `Violão`, `Vocal`, `Backing vocal`) ou `Outro instrumento`; ao escolher outro aparece um campo de texto para indicar qual instrumento vai tocar. Valores antigos personalizados abrem automaticamente em `Outro instrumento`.
- Seletor de membro da equipa esconde a pesquisa e mostra apenas o membro selecionado; clicar nele desseleciona e volta a mostrar a pesquisa.
- Versões de `package.json` e `worker/package.json` atualizadas para 1.12.0.

### Adicionado

- Preview inline de YouTube e Spotify nos itens do setlist do detalhe do evento, nas páginas públicas de eventos e de músicas e no histórico, com o mesmo botão de ouvir/fechar e fallback para o link original quando o serviço não é suportado.
- Preview de mídia partilhado com altura maior no Spotify (352px), YouTube em proporção 16:9 e sem indentação lateral nos eventos para ocupar a largura disponível.
- Corrigida a altura do preview YouTube com contentor `aspect-video` e iframe a preencher o contentor, evitando a faixa fina de 150px.
- Preview YouTube passa a usar contentor com `padding-bottom: 56.25%` e iframe absoluto, garantindo 16:9 mesmo com iframes substituídos pelo navegador.
- Texto do formulário de substituição esclarece que só o membro é substituído e a função/ministro se mantêm.
- Versões de `package.json` e `worker/package.json` atualizadas para 1.11.4.

### Adicionado (Bloco E: indisponibilidade por evento)

- Tabela `member_unavailability` com indisponibilidade por evento e utilizador (`event_id`, `user_id`, `substituted_at`), sem intervalos que afetem outros eventos.
- Qualquer membro escalado, ministro ou não, pode marcar indisponibilidade em eventos publicados futuros apenas se estiver na equipa; só pode voltar a marcar disponibilidade enquanto não tiver sido substituído.
- Painel de disponibilidade no detalhe do evento: estado disponível, indisponível ou substituído, com diálogo de confirmação ao marcar indisponibilidade.
- No detalhe do evento, administradores veem a tag "Indisponível" na equipa, o link para substituir e o formulário de substituição prioriza membros indisponíveis e bloqueia escolher um membro indisponível como substituto.
- Ao substituir um membro indisponível, a indisponibilidade fica marcada como substituída e o membro substituído perde a possibilidade de voltar a marcar disponibilidade para esse evento.
- Notificações push `member_unavailable` e `member_available` para administradores, líderes e admins master da organização, com `notification_job.subject_user_id`, payload por evento sem motivo clínico e validação no worker por papel na organização ou admin master.
- Cancelamento de jobs pendentes de disponibilidade quando o evento é cancelado; remoção de um membro da equipa resolve a indisponibilidade pendente.
- Migração `drizzle/0019_member_unavailability.sql`, testes de ações, testes de integração e testes de payload do worker.
- Versões de `package.json` e `worker/package.json` atualizadas para 1.10.0.

### Alterado

- A configuração inicial em `/admin/configuracoes` conclui-se automaticamente quando os 5 passos estão cumpridos, com animação de colapso na primeira abertura (também quando já estava concluída sem animação registada) e faixa compacta “Configuração inicial concluída”. A ação de conclusão só é enviada depois do fecho para não interromper a animação; reabrir manualmente desativa a conclusão automática até nova conclusão.
- Versões de `package.json` e `worker/package.json` atualizadas para 1.9.1.

### Adicionado (Bloco D: repertório, administração e operações)

- Tags de músicas por organização (`song_tag`, `song_tag_link`), gestão em `/admin/configuracoes`, atribuição na edição da música, filtro no repertório e pesquisa MiniSearch por tags.
- Última vez cantada por música calculada a partir de eventos finalizados anteriores à data atual, com data visível no repertório.
- Preview inline de YouTube (domínio `youtube-nocookie.com`) e Spotify apenas ao clicar, com URLs validadas e iframe sujeito à CSP existente.
- `/admin/configuracoes` com configuração inicial guiada para o admin, definições operacionais por organização (horário padrão de novos eventos) e resumo não secreto do ambiente.
- `installation_setting` passa a ter unicidade por `(organization_id, key)`, permitindo configurações independentes por organização.
- Exportação do repertório em CSV com rate limit (`/repertorio/exportar`), importação de CSV no ecrã de importação com validação, rate limit e avisos por linha, e descarregamento como modelo.
- Rota imprimível `/repertorio/imprimir` para imprimir ou guardar em PDF, com o repertório oficial e externo e rate limit por utilizador.
- `/admin/estatisticas` com membros por papel, músicas por banco, eventos por estado, próximos eventos publicados e músicas mais usadas, em cache curto.
- Novos índices em `event(status, event_date)` e `event_song(song_id)`.
- Página `/admin/membros` com seletor customizado de organização, filtros por suborganização, tags visíveis em cada membro e textos mais claros para estados vazios e ações de associação.
- Menu da conta separa a secção Administração da secção Admin master, exclusiva para quem tem acesso global, com ligação ao novo `/admin/master` (nova organização principal, lista de organizações e administradores globais).
- Testes unitários de CSV e preview de mídia e ajustes E2E.
- Versões de `package.json` e `worker/package.json` atualizadas para 1.9.0.

### Adicionado (Bloco C: PWA offline com IndexedDB)

- Service worker versionado com manifesto de precache gerado no build (`scripts/generate-sw-precache.ts`), cache-first para assets estáticos, network-first para navegação com fallback para ecrãs offline e limpeza de caches antigas no `activate`.
- Service worker deixa de intercetar `/api/*`, páginas de partilha, pedidos RSC/POST e mantém os handlers de push e `notificationclick`.
- Armazenamento IndexedDB por utilizador com stores para eventos, detalhes, setlists, repertório e metadados de sincronização (`lastSyncedAt`).
- Sincronização de snapshots ao abrir, ao recuperar rede, ao focar a janela e ao voltar a ficar visível; dados antigos mostram aviso de desatualização com data e hora.
- Ecrãs `/offline`, `/offline/eventos` e `/offline/repertorio`; navegação offline para eventos e repertório usa o último snapshot e redireciona para aviso quando não existe.
- Modo offline sem mutações: banner de leitura, submissão de formulários bloqueada e ações indisponíveis com mensagem clara.
- Botão “Limpar dados offline” em `/perfil` e `/offline`; logout limpa IndexedDB e o identificador local.
- Testes unitários do adaptador IndexedDB com `fake-indexeddb`, E2E offline com `context.setOffline(true)`, limpeza no logout e remoção de cache antiga.
- Correções de clareza em administração: indicador da organização em gestão, separação de membros/suborganizações/admin master, remoção de módulos da organização principal, botão de apagar organização com dialog de confirmação e correção do fecho ao abrir uma suborganização.
- Versões de `package.json` e `worker/package.json` atualizadas para 1.8.0.

### Adicionado (Bloco G: multitenancy, organizações e papéis)

- Tabelas `organization` (com hierarquia pai/filho) e `organization_member` com papéis `admin`, `leader`, `minister` e `member`; admin existe apenas na organização principal e as suborganizações agrupam membros e podem representar Louvor, Diaconia, Kids ou outras áreas.
- Papel global `admin master` (`user.is_master_admin`): vê e gere todas as organizações principais e suborganizações, alterna entre todas no menu e pode atribuir o papel a outros membros. Admins existentes e o bootstrap local foram promovidos a master. O master vê sempre o switcher no menu e pode criar novas organizações principais em `/admin/membros`.
- Isolamento por `organization_id` em eventos, músicas, convites, auditoria e configurações; dados existentes migrados para a organização principal inicial e ministérios existentes convertidos em suborganizações.
- Contexto de organização ativa por cookie, switcher de organização no menu quando o utilizador pertence a mais de uma e gestão de membros por organização.
- Permissões separadas: líderes e admins gerem eventos, repertório e partilha; membros e ministros mantêm acesso contextual ao setlist; administração de membros, papéis, convites e auditoria continua exclusiva de admins.
- Convites para contas existentes adicionam o utilizador à organização ativa sem criar nova conta.
- Suborganizações acessíveis no perfil e na administração de membros; interface passa a falar em suborganizações.
- E2E passa a criar uma base de dados temporária por execução, aplicar migrações e seed nela e apagá-la no fim, sem tocar na base de desenvolvimento.
- Módulos ativos por organização e suborganização (`home`, `repertoire`, `events`, `agenda`, `history`, `notifications`), com navegação filtrada no menu e guardas de rota; uma suborganização como Diaconia ou Kids pode ficar sem Repertório.
- Switcher passa a listar também suborganizações acessíveis, e `/organizacoes` mostra todos os contextos com o papel em cada um; admins herdam as suborganizações da sua igreja e admin master vê todas.
- Página `/admin/organizacoes` para configurar nome, tipo e módulos ativos de organizações e suborganizações, com criação de novas organizações principais pelo admin master.
- Plano de evolução centralizado em `docs/EVOLUTION-PLAN.md`, incluindo temas por utilizador/favicon e melhorias da home.
- Versões de `package.json` e `worker/package.json` atualizadas para 1.7.0.

### Adicionado (Bloco B: partilha pública e notificações)

- QR code local em SVG no momento da criação do link público, com texto alternativo, nome do evento e link copiável, gerado a partir de `NEXT_PUBLIC_APP_URL`.
- Botões de impressão na página pública e na vista administrativa do evento, com folha de estilos de impressão sem menus, botões ou controlos.
- Endpoint `/partilhar/eventos/[token]/calendario.ics` conforme RFC 5545: CRLF, dobra a 75 octetos, texto escapado, `UID` estável, `DTSTAMP` em UTC, `TZID=Europe/Lisbon` com `VTIMEZONE`, `SEQUENCE` incrementado e `METHOD:PUBLISH`; eventos sem hora saem como dia inteiro.
- Estado `cancelled` para eventos, com cancelamento confirmado por dialog, remoção da partilha pública, cancelamento de jobs pendentes e notificação `event_cancelled`.
- Notificações `event_updated` (agrupadas numa janela de 2 minutos por evento e utilizador), `event_cancelled`, `member_unavailable` e `member_available`; o worker revalida estado do evento, escalação e administrador ativo antes do envio.
- Testes de ICS (mudança de hora, dia inteiro, caracteres especiais, linhas longas), QR, chaves de notificação, worker, integração de agrupamento/cancelamento e E2E do ICS e do QR.
- Versões de `package.json` e `worker/package.json` atualizadas para 1.6.0.

### Adicionado (Bloco A: infraestrutura, segurança e CI)

- Rate limit partilhado em Redis: cliente TLS estrito em `src/lib/security/redis.ts`, script Lua atómico com `INCR`, `PEXPIRE` e `PTTL`, chaves com prefixo e hash SHA-256, fallback em memória em erro ou timeout, prioridade a `x-vercel-forwarded-for` e integração no Better Auth via `rateLimit.customStorage.consume`.
- CSP estática sem nonce compatível com `cacheComponents` e PPR, HSTS em produção, `Cache-Control: no-store` e `Referrer-Policy: no-referrer` nas páginas de partilha.
- Tokens de partilha guardados apenas como hash SHA-256 em duas fases de migração; o token em claro só é devolvido na criação e a interface permite revogar ou gerar novo link.
- Auditoria com `audit_log`, helper `recordAudit` com sanitização de metadados e página `/admin/auditoria` com filtros por ação, entidade e datas.
- Retenção no worker para jobs terminais, `notification_log` e `audit_log`; página pública `/privacidade`, exportação dos dados pessoais em JSON em `/perfil` e anonimização administrativa com confirmação explícita.
- CI com `pnpm audit --prod --audit-level=high`, cobertura V8 com thresholds, verificação de histórico e drift do Drizzle, Playwright com Chromium e axe WCAG 2.0/2.1/2.2 A/AA, incluindo servidor local de email para recuperação de palavra-passe.
- Testes de rate limit/Lua/fallback, sanitização de auditoria, hash de tokens, anonimização, validação de ambiente, retenção do worker e E2E/axe.
- Transições de estado do evento com View Transitions (finalizar, guardar rascunho, criar e revogar link público), expansão fluida de eventos na Agenda e contadores animados reutilizáveis, com fallback para movimento reduzido e navegadores sem suporte.
- Ajustes de contraste em toasts, avatar do menu, ecrã de estado e shell de autenticação detetados pelo axe.
- `/privacidade` indica categorias de subcontratantes em vez de fornecedores concretos, para não ficar desatualizada quando a infraestrutura mudar.
- Confirmações de apagar membro, anonimizar dados e revogar convite usam um dialog modal acessível (`ConfirmDialog`) em vez de `window.confirm`, com foco no cancelar, fecho por Escape, bloqueio de scroll e proteção durante o processamento.
- Versões de `package.json` e `worker/package.json` atualizadas para 1.5.0.

### Adicionado

- Checkbox "Cifra verificada" ao criar músicas em `/repertorio/nova` e em cada item da pré-visualização de importação em `/repertorio/importar`, incluindo o estado `chordsVerified` nos schemas, ações de servidor e testes.

### Alterado (cobertura completa de toasts)

- Toasts de sucesso e erro nas ações restantes de administração de ministérios e atribuições, eventos (duplicar, finalizar ou guardar rascunho, substituir e remover membros, eliminar), repertório (criar e eliminar músicas e versões), aceitação de convite, tom preferido e instrumentos do perfil.
- Ações de servidor passam a devolver resultados em vez de redirecionar diretamente, permitindo mostrar o toast antes da navegação no cliente.
- Testes das ações de ministérios, eventos, repertório e aceitação de convite em `src/app/admin/membros/actions.test.ts`, `src/app/eventos/actions.test.ts`, `src/app/repertorio/actions.test.ts` e `src/app/convite/[token]/actions.test.ts`.

### Corrigido

- No telemóvel, ao abrir a app instalada, a última aba principal ativa é restaurada em vez de voltar sempre ao Início, e o estado ativo da navegação sincroniza com o URL ao retomar a página.
- Versões de `package.json` e `worker/package.json` atualizadas para 1.4.0.

## [1.2.0] - 2026-12-28

### Adicionado (toasts, navegação instantânea e avisos no computador)

- Sistema de toasts do shadcn (Sonner) em todo o app (`src/components/ui/sonner.tsx`, `Toaster` no layout raiz), usado para sucesso, erro, aviso e informação em autenticação, perfil, notificações, repertório, eventos, administração e tour PWA.
- Banner de lembretes da home adapta o texto à plataforma: no computador pede para ativar notificações no navegador; no telemóvel mantém a instrução de instalação do app.
- Navegação mais rápida: remoção das animações de entrada que atrasavam a troca de rota (`PageTransition` sem opacidade/deslocamento e fim do `stagger-enter`) e prefetch em todos os links internos de navegação.
- Testes da cópia do banner por plataforma em `src/lib/notifications/permission.test.ts`.
- Versões de `package.json` e `worker/package.json` atualizadas para 1.2.0.

### Adicionado (recuperação de palavra-passe)

- Recuperação de palavra-passe gerida por administradores em `/admin/membros`: botão "Recuperar palavra-passe" envia o link por email via Better Auth e Brevo, com cooldown de 1 minuto por membro.
- Página pública `/redefinir` para definir nova palavra-passe com token de uso único válido por 1 hora e confirmação de palavra-passe.
- Endpoint público `/api/auth/request-password-reset` desativado e sessões revogadas ao redefinir a palavra-passe (`revokeSessionsOnPasswordReset`).
- Testes de política de reset, envio para administradores e cooldown em `src/lib/auth/policy.test.ts` e `src/app/admin/membros/actions.test.ts`.

### Adicionado

- Revisão transversal de acessibilidade e performance: tabs segmentados reutilizáveis (`src/components/ui/segmented-tabs.tsx`) com `aria-controls`, painel `tabpanel`, roving tabindex e setas/Home/End; rótulos específicos por música em tom/remoção do setlist e por dispositivo nas notificações; associações `aria-describedby`/`aria-invalid` nos formulários; regiões `aria-live` nas pesquisas e na reordenação do setlist; dias do calendário da Agenda descritos com datas e eventos para leitores de ecrã; títulos `h1`/`h3` em estados vazios, histórico e membros; `lang="pt-BR"` na raiz e no erro global; link para saltar ao conteúdo nas páginas públicas; foco de `StatusScreen` preservado como landmark principal.
- Desempenho: índices MiniSearch criados só quando há pesquisa no repertório e nos seletores, carregamento diferido do setlist editável e do formulário de adicionar música no detalhe do evento, e memoização da filtragem do histórico.
- Testes de `SegmentedTabs` (`src/components/ui/segmented-tabs.test.tsx`) e de `EmptyState` (`src/components/ui/empty-state.test.tsx`).
- Importação em `/repertorio/importar` aceita músicas únicas além de playlists do YouTube e Spotify: links `youtube.com/watch?v=...`, `youtu.be/...`, `open.spotify.com/track/...` e `open.spotify.com/intl-xx/...`; Shorts do YouTube continuam fora do âmbito. Textos da rota e documentação atualizados.
- Detalhe de snapshots em `/historico/[id]`, com vista de leitura do evento finalizado (equipa, atribuições e programação) partilhada com o link público; os cartões do histórico passam a ser clicáveis.
- Agenda com destaque visual para dias e eventos passados, ordenação dos próximos eventos antes dos passados e secção "Próximas escalas" quando o mês já passou ou não tem eventos futuros, com atalho para o mês atual.
- Tour de instalação do PWA na ecrã inicial: bottom sheet em passos, com ilustrações vetoriais animadas e gesto de toque, exibido ao abrir o app no telemóvel enquanto não estiver instalado. No computador o fluxo permanece normal.
- Tutorial de instalação reutilizado em `/notificacoes`, com passos próprios para Safari (iPhone/iPad), Chrome e Samsung Internet (Android), incluindo copiar o endereço quando o iPhone está noutro navegador.
- Testes de deteção de plataforma/navegador, regras de exibição e passos do tour (`src/lib/pwa/install-tutorial.test.ts`) e do diálogo acessível (`src/components/pwa/install-tour-dialog.test.tsx`).

### Corrigido

- Contraste AA em tema claro para `--warning`, `--success` e placeholders de formulários; animação da barra de progresso da importação desativada com `prefers-reduced-motion`.
- Logout passa a fazer navegação completa para `/login` em vez de navegação de cliente, evitando que a ecrã autenticada em cache continue visível no mobile até carregar em Sair outra vez.

### Alterado

- Título de Ministro com a cor de destaque da app (`MinisterBadge`) na home, agenda, eventos, equipa do evento e link público.
- Eventos em que o utilizador está escalado mostram o badge `Escalado · <atribuição>` com borda grossa na cor da app na próxima escala, próximos eventos, Agenda e Eventos.

### Alterado

- BPM apresentado em badge em todas as vistas onde o tom aparece (setlist numerado e categorias especiais, home, histórico, repertório, perfil e páginas públicas), deixando de ficar escondido no fim da linha de metadados truncada.
- Equipa do evento editável linha a linha para administradores: alterar a função, alternar o estado de ministro e guardar sem sair da página.
- Na pesquisa de membros da equipa, clicar novamente no membro selecionado desmarca a seleção.

### Segurança (rate limit e repositório)

- Rate limiting local em memória para Server Actions e rotas da aplicação (`src/proxy.ts`, `src/lib/security/rate-limit.ts`), com limites mais apertados no aceite de convite e na página de redefinição.
- Rate limiting do Better Auth ativado com regras específicas para login, login social, redefinição de palavra-passe e logout.
- Documentação de contribuição para repositório público: `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `AGENTS.md` reescrito para qualquer contribuidor, templates de issue e Pull Request em `.github/`.
- Workflow de CI com permissões mínimas (`contents: read`), concorrência por ref e timeout.
- Testes de rate limit e do proxy em `src/lib/security/rate-limit.test.ts` e `src/proxy.test.ts`.

## [1.0.0] - BPM, Escalas Publicadas, Histórico Mensal e Estados de Erro

### Adicionado

- Estados de erro e 404 (`src/app/not-found.tsx`, `src/app/error.tsx`, `src/app/global-error.tsx`) com `StatusScreen` partilhado, recuperação por `reset` e referência de erro em monoespaçado.
- Campo BPM opcional nas músicas do repertório (`song.bpm`) e snapshot no setlist (`event_song.bpm`, migration `0008_round_sinister_six.sql`), visível no repertório, na setlist do evento, nas páginas públicas, no histórico e na home.
- Indicador de múltiplas versões na pesquisa de músicas do evento (badge com a contagem quando a música tem mais de uma versão).
- Metadados Next.js por página (`buildPageMetadata`), Open Graph/Twitter, `metadataBase` e `generateMetadata` nas páginas públicas de evento e música.
- Histórico de eventos agrupado por mês, com cabeçalho por mês e contagem de eventos.
- Testes do calendário e agrupamento mensal (`src/lib/events/calendar.test.ts`), da visibilidade de eventos (`src/lib/events/access.test.ts`), do histórico (`src/components/history/history-list.test.tsx`), dos estados de erro e 404 (`src/components/system/status-screen.test.tsx`), dos metadados (`src/lib/metadata.test.ts`) e do `ThemeToggle` (`src/components/layout/theme-toggle.test.tsx`).

### Alterado

- O script `build` passa a aplicar as migrations pendentes (`drizzle-kit migrate && next build`), incluindo o deploy de produção na Vercel; `drizzle.config.ts` usa as mesmas definições de SSL da aplicação.
- Todos os utilizadores consultam as escalas publicadas na Agenda, na Home e em Eventos, mesmo sem estarem escalados; a atribuição pessoal continua em destaque e os rascunhos ficam restritos a administradores.
- Navegação inferior mobile com um único fundo ativo por item, dimensões iguais em todos os itens e nome do utilizador truncado.
- Menu de conta mobile em bottom sheet via portal, com backdrop, bloqueio de scroll, `safe-area`, foco inicial e navegação por teclado.
- Calendário da Agenda em grelha editorial sem caixas por dia, com destaque do dia atual, `aria-current="date"`, pontos de eventos e `+N`.
- Documentação de design, arquitetura, base de dados, regras de negócio, testes, deploy, estado do projeto e changelog atualizada.
- Versões de `package.json` e `worker/package.json` atualizadas para 1.0.0.

### Corrigido

- Zoom automático no iOS ao focar campos com fonte inferior a `16px`.
- Inscrição push do navegador e do servidor removida quando a permissão de notificações é revogada no dispositivo.
- Erro de hidratação do `ThemeToggle` (React #418) eliminado com alternância de ícones apenas por CSS e label estável.
- Campo "Nome do ministério" recuperou a altura `h-11` no mobile ao aplicar `flex-1` só a partir de `sm`.

## [0.9.0] - Navegação com Cache Privado e Permissões Reativas

### Adicionado

- Cache privado por sessão (`use cache: private` com `cacheLife("minutes")`) nas ecrãs internas, incluindo utilizador atual, para a navegação reaproveitar o conteúdo sem mostrar skeleton em cada troca de página.
- Prefetch de rotas dependentes de URL (`/agenda`, `/eventos/[id]`, `/repertorio/[id]`, edição de evento e música) para resolver os dados antes do clique.
- Testes unitários da apresentação do estado de permissão de notificações (`src/lib/notifications/permission.test.ts`).

### Alterado

- Invalidação de cache de cliente alargada a início, eventos, agenda e histórico nas mutações de eventos (`revalidateEventViews`), e a perfil, repertório e membros nas mutações correspondentes.
- Documentação de arquitetura, estado do projeto, testes e notificações atualizada para o modelo de cache privado e permissões reativas.
- Versões de `package.json` e `worker/package.json` atualizadas para 0.9.0.

### Corrigido

- Estado "Permissão" em `/notificacoes` atualiza imediatamente para "Autorizada" após autorização e acompanha alterações feitas nas definições do navegador.

## [0.8.1] - Revisão Visual, Marca e Emails Customizados

### Adicionado

- Logo SVG do Cântico (`public/brand/*.svg`, `Logo`/`LogoMark`) e variantes clara/escura, monocromática e ícone.
- Favicon SVG (`src/app/icon.svg`) e ícones PWA atualizados (`icon-maskable-512x512.png`, `apple-touch-icon.png`, `badge-72x72.png`, `icon-192x192.png`, `icon-512x512.png`).
- Componentes `PageHeader`, `EmptyState`, `AuthShell` e `PublicShell` reutilizados em páginas autenticadas, de autenticação e públicas.
- Templates de email em `src/lib/email/templates.ts` para convite e redefinição de palavra-passe, com marca, tema claro/escuro, CTA e fallback textual.
- Testes dos templates de email (escape de HTML, URL, imagem de marca e conteúdo).

### Alterado

- Revisão visual de todas as páginas e formulários: superfícies `rounded-2xl` com sombra subtil, hierarquia tipográfica, tabs com alvos >=44px, foco visível e alinhamento mobile-first.
- Erros de formulário passaram para a linha do label (`FormField`/`FieldLabelRow`, `role="alert"`), removendo espaços reservados e deslocamentos; `FormMessage` em caixa tingida.
- Selects com estilo global consistente (seta e padding) e remoção de `appearance-none pr-9` redundantes.
- Skeletons com shimmer e `aria-busy`, textos "A carregar ..." em português.
- `scroll-smooth` desativado em `prefers-reduced-motion`.
- Limpeza de assets padrão não usados (`file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`, `favicon.ico`).

## [0.8.0] - Fase 8: Funcionalidades Avançadas

### Adicionado

- Tabelas `ministry` e `user_ministry` e campos `song.original_key`, `song.chords_url`, `song.chords_verified` (migration `0007_wise_runaways.sql`).
- Gestão de membros e ministérios em `/admin/membros`, links admin no menu de utilizador.
- Agenda mensal `/agenda` com calendário e escalas do utilizador (todos os eventos para admin).
- Substituição de membro em evento com ressincronização de notificações.
- Importação em lote de músicas por playlist YouTube/Spotify ou lista manual, com pré-visualização editável, verificação de duplicados e escolha Oficial/Externas.
- Tom original obrigatório e usado como fallback no setlist; cifra CifraClub opcional com estado verificado.
- Homepage com dados reais em vez de mock e selects com seta/padding global consistente.

## [0.7.0] - Fase 7: Testes, Segurança e Produção

### Adicionado

- `pnpm check:secrets` e `src/lib/security/secret-scan.ts` (também no CI).
- Cabeçalhos de segurança no Next.js e `poweredByHeader: false`.
- Testes adicionais de autenticação, eventos, tags e reordenação (43 testes).
- Documentação de checklist de produção, backups/restauro, monitorização e revisão de segurança.

## [0.6.0] - Fase 6: Compartilhamento Público

### Adicionado

- Tabela `event_share` (migration `0006_magical_james_howlett.sql`) com tokens seguros e revogação imediata.
- Gestão de link público no detalhe do evento (criar, gerar novo, revogar) apenas para admin e eventos finalizados.
- Páginas públicas `/partilhar/eventos/[token]` e `/partilhar/musicas/[songId]` somente de leitura e sem dados privados.
- Libertação de `/partilhar/*` no `proxy`.
- Tema claro/escuro/automático com `next-themes` (provider no layout e toggle na sidebar/header).
- Tom obrigatório ao adicionar música ao setlist; bloqueio do botão até selecionar música/versão; desseleção por novo clique; cursor `not-allowed` em controlos desativados.

## [0.5.0] - Fase 5: PWA e Notificações

### Adicionado

- Tabelas `push_subscription`, `notification_job` e `notification_log` (migration `0005_perfect_annihilus.sql`).
- Service Worker push, tutorial adaptado a Android/iPhone/desktop e gestão de inscrições por dispositivo em `/notificacoes`.
- Agendamentos persistentes na publicação, 24h antes e no dia do evento, com fuso `APP_TIMEZONE` e `DEFAULT_EVENT_TIME`.
- Worker independente com `FOR UPDATE SKIP LOCKED`, idempotência, tentativas limitadas, backoff, validação de destinatário e monitorização por logs/consultas.
- Revogação da inscrição do dispositivo atual no logout.

## [0.4.0] - Fase 4: Eventos, Setlists e Escalas

### Adicionado

- Tabelas `event`, `event_minister`, `event_song` e `user_instrument_tag` (migration `0004_quiet_gabe_jones.sql`).
- CRUD de eventos, duplicação sem data, estados rascunho/finalizado, equipa e atribuições, permissão contextual de ministro.
- Setlist numerado e categorias especiais com limites de externas validados no servidor, bloqueio de músicas repetidas, versões específicas, tom por evento e snapshots.
- Perfil real com edição de nome, tags de instrumentos e tons preferidos; pesquisa MiniSearch com debounce.
- Página `/historico` com eventos finalizados e snapshots; skeletons nas novas páginas.

## [0.3.0] - Fase 3: Repertório Musical

### Adicionado

- Tabelas `song`, `song_version` e `user_song_preference` (migrations `0002_flashy_shocker.sql` e `0003_quick_maggott.sql`).
- Repertório Oficial e Externas com busca, versões por link, cache por tags e tom preferido por utilizador. A primeira versão precisa apenas do link; nome da versão e intérprete ficam opcionais para gravações adicionais.
- Gestão administrativa de músicas e versões em `/repertorio/nova` e `/repertorio/[id]`.
- Formulários com `react-hook-form`, validação `onTouched`, bordos `user-invalid`, erros em slots fixos e limites de tamanho por campo; skeletons nas páginas dinâmicas.

## [0.2.0] - Fase 2: Autenticação e Permissões

### Adicionado

- Better Auth com Drizzle ORM e tabelas `user`, `session`, `account`, `verification` e `invitation` (migration `0001_soft_lifeguard.sql`).
- Login por email/palavra-passe e Google, convites via Brevo (plano gratuito, sem domínio próprio), papéis `admin`/`user`, sessões de 90 dias com renovação a cada 30 dias.
- Páginas `/login`, `/convite/[token]` e `/admin/convites`, proteção de rotas em `src/proxy.ts` e DAL em `src/lib/auth/session.ts`.
- Script `pnpm auth:create-admin` para o primeiro administrador.

## [0.1.0] - Fase 1: Fundação e Infraestrutura

### Adicionado

- Projeto Next.js 16.5.3 (App Router, TypeScript, Tailwind CSS v4) com shadcn/ui e identidade visual Impeccable (`PRODUCT.md`, `DESIGN.md`, `globals.css`).
- Shell mobile-first em modo `Operate` (`AppShell` com navegação inferior móvel e barra lateral em desktop).
- Validação de ambiente com Zod (`src/lib/env.ts`) e `.env.example`.
- Configuração do Drizzle ORM com PostgreSQL (`src/lib/db/`) e migration inicial `drizzle/0000_demonic_baron_strucker.sql` (`installation_setting`).
- Estratégia de cache com tags centralizadas (`src/lib/cache/`).
- Fundação PWA: `src/app/manifest.ts`, `public/sw.js`, `SwRegister` e ícones PNG (`192x192`, `512x512`, `180x180`).
- Endpoint de saúde `GET /api/health`.
- Worker independente em `worker/` com logger seguro e `worker/Dockerfile` não-root.
- Pipeline de CI no GitHub Actions (`.github/workflows/ci.yml`) e suíte Vitest.
