# PLANO COMPLETO DE DESENVOLVIMENTO

## Aplicação de repertório musical, eventos, escalas e notificações

## 1. Objetivo do projeto

Desenvolver uma aplicação web responsiva, mobile-first, para gerir o repertório musical, versões de músicas, eventos, setlists e escalas dos ministros de louvor de uma igreja.

A aplicação deverá funcionar como uma **Progressive Web App (PWA)**, permitindo que os membros a instalem no ecrã inicial dos seus celulares e recebam notificações push sobre as escalas em que estão envolvidos.

O projeto será disponibilizado publicamente no GitHub para que outras igrejas possam fazer fork e instalar a sua própria versão, com base de dados e instalação independentes.

Não implementar multi-tenancy. Cada instalação será independente, sem tabelas de organizações ou igrejas.

**Prioridade máxima: segurança, integridade dos dados, simplicidade de utilização e facilidade de manutenção.**

## 2. Stack tecnológica

- Next.js com App Router: frontend e backend.
- TypeScript.
- Tailwind CSS.
- shadcn/ui.
- Impeccable: identidade visual e consistência da interface.
- Better Auth: autenticação.
- PostgreSQL.
- Drizzle ORM e migrations versionadas.
- Zod: validação.
- React Hook Form: formulários.
- MiniSearch: pesquisa local.
- Brevo: envio de emails (API gratuita, sem domínio próprio).
- Web Push API, Service Worker e Notifications API: notificações push.
- Vercel: hospedagem da aplicação.
- PostgreSQL em VPS com Coolify.
- Coolify na VPS: execução dos Cron Jobs e do worker de notificações.
- GitHub Actions: CI, testes automatizados e verificações de qualidade.

Não criar um backend separado. O Next.js será responsável pelo frontend, lógica de negócio, operações no servidor e endpoints necessários.

O worker de notificações será um processo independente, executado num container separado na VPS.

Antes de adicionar dependências, verificar o que já existe no projeto e se as funcionalidades podem ser implementadas com as ferramentas instaladas.

## 3. Arquitetura e infraestrutura

A arquitetura deverá separar a aplicação web, a base de dados e o processamento de tarefas.

### 3.1. Aplicação web

- Desenvolvida em Next.js.
- Hospedada na Vercel.
- Responsável pela interface, autenticação, operações de negócio e endpoints.
- Não deverá conter tarefas críticas que dependam de timers em memória.

### 3.2. Base de dados

- PostgreSQL hospedado na VPS.
- Gerido pelo Coolify.
- Acesso restrito à aplicação e aos serviços autorizados.
- Não expor a porta do PostgreSQL publicamente.
- Utilizar ligações seguras e credenciais específicas por serviço.
- Implementar backups automáticos e testes de recuperação.

### 3.3. Worker de notificações

Criar um worker independente da aplicação web.

Responsabilidades:

- Procurar notificações pendentes.
- Processar agendamentos vencidos.
- Enviar notificações push.
- Atualizar estados.
- Repetir tentativas quando apropriado.
- Registar falhas e resultados.
- Recuperar tarefas que não foram concluídas.

O worker deverá funcionar num container separado, gerido pelo Coolify, sem disponibilizar uma porta pública.

### 3.4. Cron Jobs

**Escolha definitiva: Coolify na VPS.**

Não utilizar GitHub Actions para executar os agendamentos de notificações.

O Coolify será responsável por executar periodicamente o comando de processamento do worker.

Frequência inicial: a cada minuto.

O mecanismo deverá ser persistente, recuperável e independente de utilizadores estarem com a aplicação aberta.

O GitHub Actions será utilizado apenas para:

- Executar testes.
- Verificar TypeScript.
- Executar lint.
- Verificar qualidade do código.
- Executar builds.
- Apoiar o processo de deploy.

### 3.5. Separação de responsabilidades

- Vercel: aplicação web.
- Coolify: gestão dos containers, worker e agendamento.
- PostgreSQL: persistência dos dados.
- Brevo: emails.
- Web Push: notificações nos dispositivos.
- GitHub: código-fonte, versionamento e CI.

A comunicação entre os serviços deverá utilizar ligações seguras e credenciais com privilégios mínimos.

## 4. Segurança: prioridade permanente

A segurança deverá ser considerada em todas as fases, desde a arquitetura inicial até à produção.

Não deixar a segurança apenas para uma revisão no final.

### 4.1. Autenticação e autorização

- Utilizar Better Auth.
- Verificar sessões no servidor.
- Verificar permissões em todas as operações protegidas.
- Não confiar em dados enviados pelo cliente.
- Não considerar que esconder um botão é suficiente para proteger uma funcionalidade.
- Aplicar autorização em Server Actions, Route Handlers e serviços.
- Impedir acesso a dados de outros utilizadores.
- Proteger operações administrativas.

### 4.2. Proteção de dados

- Validar entradas com Zod no servidor.
- Utilizar queries parametrizadas através do ORM.
- Evitar SQL inseguro.
- Não expor segredos no frontend.
- Não enviar dados privados desnecessários ao navegador.
- Não guardar credenciais em código-fonte.
- Não registar palavras-passe, tokens ou segredos nos logs.
- Restringir os dados devolvidos por cada endpoint.
- Aplicar políticas de acesso aos dados por utilizador e evento.

### 4.3. Gestão de segredos

As variáveis sensíveis deverão ser armazenadas nos mecanismos seguros de configuração dos serviços.

Exemplos:

- Credenciais PostgreSQL.
- Segredos do Better Auth.
- Chaves Google OAuth.
- Chaves VAPID.
- API Key do Brevo.
- Segredos de integração entre serviços.

Nunca:

- Colocar segredos no GitHub.
- Cometer ficheiros `.env` com credenciais reais.
- Expor chaves privadas ao navegador.
- Incluir tokens em mensagens de erro.
- Partilhar credenciais entre serviços sem necessidade.

Criar um `.env.example` sem valores reais.

### 4.4. Segurança da infraestrutura

- Utilizar HTTPS em produção.
- Configurar firewall na VPS.
- Restringir acesso SSH.
- Preferir autenticação SSH por chaves.
- Utilizar MFA nos serviços que suportem essa funcionalidade.
- Manter dependências atualizadas.
- Monitorizar vulnerabilidades.
- Restringir portas públicas.
- Não expor o PostgreSQL.
- Manter backups protegidos.
- Testar recuperação de backups.
- Utilizar permissões mínimas nos containers e serviços.

### 4.5. Segurança das notificações

- Validar a propriedade de cada inscrição push.
- Não permitir que um utilizador registe inscrições em nome de outro.
- Proteger endpoints de inscrição e revogação.
- Guardar chaves privadas exclusivamente no servidor.
- Não expor inscrições push nos endpoints públicos.
- Não permitir disparos arbitrários de notificações pelo navegador.
- Validar no servidor se o utilizador continua escalado.
- Não incluir informações pessoais sensíveis nas notificações.
- Revogar ou invalidar inscrições expiradas.
- Proteger contra processamento duplicado.
- Limitar tentativas e controlar erros.

### 4.6. Segurança dos links públicos

- Utilizar tokens aleatórios criptograficamente seguros.
- Guardar apenas o necessário para validar os tokens.
- Permitir revogação.
- Não expor emails ou dados privados.
- Não utilizar identificadores sequenciais como mecanismo de segurança.
- Aplicar rate limiting quando apropriado.
- Garantir que a revogação tenha efeito imediato.

### 4.7. Revisão contínua

Em cada fase, avaliar:

- Riscos de acesso indevido.
- Falhas de autorização.
- Exposição de dados.
- Validações incompletas.
- Dependências vulneráveis.
- Configurações inseguras.
- Problemas de cache.
- Possíveis abusos dos endpoints.

A segurança deverá prevalecer sobre a conveniência quando existir conflito entre as duas.

## 5. Autenticação e permissões

A aplicação terá dois papéis globais:

- `admin`
- `user`

Não haverá registo público. Os utilizadores serão convidados por administradores.

Formas de autenticação:

- Email e palavra-passe.
- Login com Google.
- Recuperação de palavra-passe por email.
- Convites enviados por email através do Brevo (plano gratuito, sem domínio próprio).

Sessões:

- Duração desejada de 90 dias para membros.
- Duração desejada de 30 dias para administradores.
- Implementar respeitando as possibilidades e os limites reais do Better Auth.

O primeiro administrador deverá ser provisionado através de um procedimento seguro de instalação.

### 5.1. Permissões do administrador

- Criar, editar e eliminar eventos.
- Criar e gerir repertório oficial e músicas externas.
- Gerir versões das músicas.
- Montar setlists.
- Definir ministros e atribuições em cada evento.
- Enviar convites.
- Gerir links públicos.
- Revogar links públicos.
- Gerir permissões e dados administrativos.

### 5.2. Permissões do membro

- Consultar repertório.
- Consultar eventos.
- Consultar as suas escalas e atribuições.
- Configurar instrumentos e habilidades no próprio perfil.
- Configurar tons preferidos para músicas.
- Receber notificações relacionadas com as suas escalas.
- Adicionar músicas e escolher tons apenas nos eventos em que esteja autorizado como ministro.

Ser ministro não será um papel global. Será uma permissão contextual, concedida quando o administrador escala o membro para determinado evento.

As tags pessoais de instrumentos não concedem automaticamente permissões nem determinam a escala.

## 6. Perfil e instrumentos dos membros

Cada membro poderá selecionar no próprio perfil as suas tags de instrumentos e habilidades.

Exemplos:

- Bateria.
- Baixo.
- Teclado.
- Guitarra.
- Violão.
- Vocal.
- Backing vocal.
- Outros instrumentos ou habilidades.

Essas tags representam as capacidades e preferências do membro.

**A atribuição real em cada evento será sempre feita pelo administrador.**

Exemplo: um membro possui as tags bateria e teclado, mas o administrador poderá escalá-lo como baterista num evento e como tecladista noutro.

Guardar separadamente:

- Tags de instrumentos e habilidades do perfil.
- Atribuições efetivas por evento.
- Permissão contextual de ministro em cada evento.

## 7. Repertório musical

Existirão dois bancos independentes.

### 7.1. Repertório oficial

Banco principal de músicas da igreja.

Cada música poderá ter:

- Título.
- Artista principal.
- Informações gerais.
- Uma ou várias versões/gravações.

### 7.2. Músicas externas

Banco permanente de músicas que não fazem parte do repertório oficial.

Não significa necessariamente músicas novas ou temporárias. São músicas registadas para utilização eventual e reutilização futura.

Cada música externa poderá ter:

- Título.
- Artista principal.
- Uma ou várias versões/gravações.

### 7.3. Versões das músicas

Uma música poderá possuir várias gravações ou versões.

Exemplo: uma música pode ter uma versão gravada por determinado artista e outra versão gravada por outro intérprete.

Cada versão deverá possuir:

- Identificação ou nome da versão.
- Artista/intérprete daquela gravação.
- Link obrigatório para a gravação específica.
- Link opcional para uma playlist do YouTube ou Spotify.

O mesmo funcionamento deverá existir no repertório oficial e no banco externo.

Ao pesquisar, mostrar apenas uma entrada principal por música. Quando o utilizador selecionar uma música que possua várias versões, deverá escolher a gravação específica. Se existir apenas uma versão, poderá selecioná-la diretamente.

Evitar duplicação da mesma versão. O link da gravação específica deverá ser utilizado como referência importante para identificar versões repetidas, considerando também a música a que pertence.

O evento deverá guardar a versão exata escolhida, não apenas a música principal.

### 7.4. Pesquisa

Utilizar MiniSearch para pesquisar:

- Título da música.
- Artista principal.
- Intérprete da versão.
- Nome de membros.

Agrupar as versões sob a respetiva música.

A pesquisa deverá ser rápida, com debounce e adequada a dispositivos móveis.

## 8. Tons musicais

Cada membro poderá guardar o seu tom preferido individualmente para cada música.

Tons aceitos:

`C`, `C#`, `Db`, `D`, `Eb`, `E`, `F`, `F#`, `Gb`, `G`, `Ab`, `A`, `Bb`, `B`.

Ao montar um evento, cada ministro autorizado poderá escolher o tom utilizado naquela ocasião, sem alterar a preferência dos outros membros.

O tom escolhido para o evento será guardado na respetiva música do setlist.

## 9. Eventos e setlists

Cada evento terá:

- Nome.
- Data obrigatória.
- Hora opcional.
- Responsável.
- Estado: rascunho ou finalizado.
- Ministros escalados.
- Atribuições dos ministros.
- Setlist.
- Link público opcional.

Somente administradores poderão criar e editar os dados administrativos do evento.

Ministros poderão adicionar músicas e escolher tons nos eventos em que estiverem escalados e autorizados.

### 9.1. Organização do setlist

O setlist terá até 10 músicas numeradas.

Além dessas músicas, haverá três categorias especiais, fora da numeração:

- Oferta: máximo de uma música.
- Ceia: máximo de uma música.
- Pós Palavra: máximo de uma música.

Ao adicionar uma música numerada, apresentar três possibilidades:

1. Pesquisar e selecionar uma música do repertório oficial.
2. Pesquisar e selecionar uma música externa já registada.
3. Criar uma nova música externa.

Depois da seleção, escolher a versão específica e, quando permitido, o tom.

### 9.2. Limites de músicas externas

As regras são:

- Músicas numeradas e Oferta, somadas, podem ter no máximo uma música externa.
- Ceia pode ter uma música externa independentemente.
- Pós Palavra pode ter uma música externa independentemente.
- O máximo absoluto é de três músicas externas por evento.

Exemplos:

- Uma música externa numerada + uma externa em Oferta: inválido.
- Uma externa numerada + uma externa em Ceia + uma externa em Pós Palavra: válido.
- Uma externa em Oferta + uma externa em Ceia + uma externa em Pós Palavra: válido.
- Duas externas numeradas: inválido.

As regras devem ser validadas no servidor e na interface, independentemente da ordem em que as músicas forem adicionadas ou removidas.

### 9.3. Ordenação

Permitir reordenar músicas através de drag and drop, com funcionamento adequado a ecrãs táteis.

A ordem deverá ser persistida.

### 9.4. Histórico e snapshots

Cada item do setlist deverá guardar um snapshot dos dados utilizados no evento:

- Título.
- Artista principal.
- Identificação da versão.
- Intérprete da versão.
- Link da gravação.
- Tom escolhido.
- Origem: oficial ou externa.
- Posição.
- Categoria.

Alterações ou exclusões posteriores no registo original não poderão modificar o histórico de eventos já realizados.

## 10. Duplicação de eventos

Permitir duplicar um evento existente.

A duplicação deverá copiar:

- Nome.
- Responsável.
- Ministros.
- Atribuições.
- Músicas.
- Versões selecionadas.
- Ordem do setlist.
- Tons.
- Categorias especiais.

**A data deverá ser obrigatoriamente removida na duplicação.**

Ao duplicar, abrir o formulário de criação de um novo evento e exigir que o administrador escolha uma nova data antes de guardar.

O evento original nunca poderá ser alterado pela duplicação.

Ao escolher a data, alertar caso já exista outro evento nessa data.

Não copiar notificações enviadas, agendamentos antigos, tokens públicos ou outros dados operacionais do evento original.

## 11. PWA e instalação no telemóvel

A aplicação deverá funcionar como uma Progressive Web App instalável, oferecendo uma experiência próxima à de uma aplicação nativa.

O objetivo é que os membros:

- Adicionem a aplicação ao ecrã inicial.
- Abram a aplicação pelo ícone do telemóvel.
- Recebam notificações mesmo quando não estiverem com a aplicação aberta.
- Sejam avisados quando forem escalados.
- Recebam lembretes um dia antes e no próprio dia do evento.

Não desenvolver aplicações nativas separadas para Android e iPhone nesta fase. Utilizar Web Push com suporte multiplataforma.

### 11.1. Estrutura técnica

Implementar:

- Web App Manifest.
- Nome e nome curto da aplicação.
- Ícones adequados para Android e iOS.
- Ícone de alta resolução.
- `display: standalone`.
- `start_url` e `scope` adequados.
- Tema e cor de fundo.
- HTTPS obrigatório em produção.
- Service Worker.
- Push API.
- Notifications API.
- Web Push com chaves VAPID.
- Gestão de inscrições e cancelamento de inscrições.
- Tratamento de notificações recebidas em segundo plano.

Utilizar as funcionalidades nativas do Next.js para manifest quando compatíveis com a versão instalada.

Não instalar dependências desnecessárias. Antes de escolher uma biblioteca para Web Push, pesquisar as opções atuais, verificar manutenção, compatibilidade e integração com Next.js.

### 11.2. Instalação no Android

A aplicação deverá identificar quando o utilizador está num dispositivo Android e apresentar instruções específicas.

Para o Google Chrome, orientar o utilizador:

1. Abrir o site da igreja no Chrome.
2. Abrir o menu dos três pontos no canto superior.
3. Escolher `Instalar aplicação` ou `Adicionar ao ecrã inicial`, conforme a opção apresentada.
4. Confirmar a instalação.
5. Abrir a aplicação através do ícone criado no telemóvel.
6. Entrar na conta.
7. Tocar em `Ativar notificações`.
8. Permitir notificações quando o Android ou o navegador solicitar autorização.

A interface deverá adaptar as instruções aos navegadores compatíveis: Chrome no Android e Safari no iPhone/iPad.

Não assumir que todos os navegadores Android apresentam exatamente os mesmos menus. Se o navegador não suportar a instalação ou Web Push, explicar a limitação e oferecer a utilização pelo navegador quando possível.

### 11.3. Instalação no iPhone

No iPhone, a aplicação deverá identificar o ambiente iOS e apresentar um tutorial próprio.

**A instalação pelo Safari e a adição ao ecrã inicial são necessárias para receber notificações Web Push no iPhone.**

Orientar o utilizador:

1. Abrir o Safari.
2. Aceder ao endereço da aplicação.
3. Tocar no botão de partilha.
4. Deslizar as opções até encontrar `Adicionar ao ecrã principal`.
5. Selecionar essa opção.
6. Ativar `Abrir como aplicação web`, quando a opção aparecer.
7. Tocar em `Adicionar`.
8. Voltar ao ecrã inicial do iPhone.
9. Abrir a aplicação pelo novo ícone.
10. Entrar na conta.
11. Tocar em `Ativar notificações`.
12. Aceitar a autorização apresentada pelo iOS.

A aplicação deverá explicar que não basta guardar o site nos favoritos do Safari: é necessário adicioná-lo ao ecrã inicial como aplicação web.

O suporte Web Push para aplicações web instaladas no ecrã inicial existe no iOS/iPadOS 16.4 ou posterior.

Se o dispositivo tiver uma versão incompatível, mostrar uma mensagem clara explicando que as notificações push poderão não estar disponíveis e orientar o utilizador a consultar a sua escala diretamente na aplicação.

Não solicitar permissão de notificações enquanto o utilizador está simplesmente a navegar no Safari. No iOS, a solicitação deverá acontecer dentro da aplicação web instalada e como consequência de uma ação explícita do utilizador.

### 11.4. Tutorial automático dentro da aplicação

Criar uma área chamada `Instalar aplicação e ativar notificações`.

O sistema deverá identificar, tanto quanto possível:

- Android ou iOS.
- Navegador utilizado.
- Se a aplicação está instalada em modo standalone.
- Se o navegador suporta Service Worker e Push API.
- Se as notificações já foram autorizadas.
- Se existe uma inscrição push ativa.

Com essas informações, apresentar o tutorial correto.

O tutorial deverá ter:

- Instruções passo a passo.
- Ícones ou ilustrações simples das ações.
- Botão para avançar entre as etapas.
- Indicação de conclusão.
- Botão para ativar notificações quando os requisitos forem cumpridos.
- Opção para consultar novamente as instruções.

O tutorial não deverá ser igual para Android e iPhone.

**Android:**

- Mostrar instruções de instalação compatíveis com o navegador.
- Depois da instalação, orientar a ativação das notificações.
- Permitir solicitar autorização através de um botão explícito.

**iPhone:**

- Explicar primeiro a instalação pelo Safari.
- Explicar como adicionar ao ecrã inicial.
- Informar que o utilizador deve abrir a aplicação pelo ícone criado.
- Só depois apresentar a ativação das notificações.

**Desktop ou navegador incompatível:**

- Mostrar informação adequada.
- Permitir utilizar a aplicação normalmente.
- Não apresentar instruções de instalação mobile que não se aplicam.

Não tentar adivinhar o estado de instalação apenas pelo User-Agent. Utilizar deteção de funcionalidades e sinais disponíveis na plataforma, como `display-mode: standalone`, `navigator.standalone` quando aplicável e eventos de instalação suportados.

A deteção deverá ter fallback e não bloquear o uso da aplicação.

## 12. Notificações push e lembretes

Esta funcionalidade é obrigatória na primeira versão.

### 12.1. Gestão das notificações

Criar uma área nas configurações do perfil chamada `Notificações`.

O membro poderá:

- Ativar notificações.
- Desativar notificações.
- Consultar o estado da autorização.
- Ver se o dispositivo está inscrito.
- Remover uma inscrição daquele dispositivo.
- Consultar instruções de instalação.

A permissão deverá ser solicitada somente depois de uma explicação clara e de uma ação do utilizador.

Não solicitar a autorização automaticamente quando o utilizador entra na aplicação pela primeira vez.

Um utilizador poderá utilizar vários dispositivos. Cada dispositivo deverá poder ter a sua própria inscrição push.

Quando o utilizador sair da conta, implementar uma estratégia segura para impedir que outra pessoa que utilize o mesmo dispositivo continue a receber notificações privadas da conta anterior.

### 12.2. Quando enviar notificações

O sistema deverá enviar notificações automáticas em três situações:

**1. Quando a escala for publicada**

Quando o administrador finalizar/publicar a escala de um evento, todos os membros escalados deverão receber uma notificação.

Título: `Nova escala publicada`

Mensagem: `Foi publicada uma nova escala. Está escalado para o evento [nome do evento], no dia [data]. Consulte as suas atribuições.`

**2. Um dia antes do evento**

Enviar uma notificação 24 horas antes do horário do evento.

Título: `Lembrete de escala`

Mensagem: `Amanhã tem evento: [nome do evento]. Consulte a sua escala e confirme as suas atribuições.`

**3. No próprio dia do evento**

Enviar uma notificação no dia do evento.

Título: `Hoje tem escala`

Mensagem: `Hoje participa no evento [nome do evento]. Consulte o horário, as músicas e as suas atribuições.`

Para eventos sem hora definida, utilizar um horário padrão configurável pela administração, documentando essa regra.

O fuso horário deverá ser configurado para a instalação, com suporte a `Europe/Lisbon` como valor inicial desta instalação. Não depender do fuso horário do servidor.

### 12.3. Regras para evitar notificações erradas ou duplicadas

- Só notificar membros que estejam efetivamente escalados no evento.
- Só enviar notificações a dispositivos com inscrição push ativa e autorização válida.
- Não enviar lembretes de escalas em rascunho.
- A publicação da escala deverá disparar a notificação inicial uma única vez.
- Se a escala for alterada, aplicar uma regra explícita para comunicar alterações relevantes aos membros afetados.
- Se um membro for removido da escala antes do lembrete, não deverá receber os lembretes seguintes.
- Se o evento for cancelado, não enviar os lembretes pendentes.
- Se a data ou hora mudar, recalcular os agendamentos.
- Se o evento for duplicado, não copiar notificações já enviadas nem agendamentos antigos.
- Se o utilizador tiver vários dispositivos ativos, enviar para cada inscrição válida.
- Remover inscrições expiradas ou inválidas quando o serviço push indicar que deixaram de funcionar.
- Registar os envios e os resultados para auditoria e diagnóstico.

### 12.4. Agendamento no Coolify

**O Coolify na VPS será o responsável pelos Cron Jobs.**

Não utilizar GitHub Actions para executar os lembretes.

Funcionamento:

1. Quando uma escala for publicada, criar os agendamentos no PostgreSQL.
2. O Coolify executará periodicamente o comando de processamento.
3. O comando será executado pelo worker dedicado.
4. O worker procurará notificações pendentes cujo horário já tenha chegado.
5. Processará os envios.
6. Atualizará os respetivos estados.
7. Se uma execução falhar, as notificações continuarão persistidas e poderão ser recuperadas na execução seguinte.

Frequência inicial: a cada minuto.

O mecanismo deverá ser persistente, recuperável e independente de utilizadores estarem com a aplicação aberta.

Não utilizar `setTimeout`, timers em memória ou tarefas dependentes de uma sessão aberta no navegador.

### 12.5. Processamento seguro das tarefas

O worker deverá:

- Processar notificações em lotes.
- Evitar que dois processos enviem a mesma notificação.
- Utilizar transações e bloqueios de registos.
- Utilizar `FOR UPDATE SKIP LOCKED` ou mecanismo equivalente, conforme a implementação.
- Utilizar chaves únicas de idempotência.
- Implementar tentativas limitadas.
- Utilizar espera progressiva entre tentativas.
- Registar falhas definitivas.
- Recuperar tarefas vencidas que não foram processadas.
- Verificar se o destinatário continua autorizado antes do envio.
- Cancelar tarefas relacionadas com eventos cancelados.
- Respeitar alterações de escala.

Não considerar uma tarefa concluída apenas porque o Cron Job foi executado.

O resultado de cada envio deverá ser confirmado pelo serviço push e registado.

Considerar que uma notificação poderá ser entregue ao serviço push sem que seja possível garantir que o sistema operativo a mostrou ao utilizador. Documentar essa limitação.

### 12.6. Monitorização do worker

Permitir identificar:

- Última execução do worker.
- Quantidade de notificações pendentes.
- Notificações enviadas.
- Notificações com falha.
- Notificações atrasadas.
- Número de tentativas.
- Erros de comunicação com os serviços push.

Criar alertas para falhas persistentes e notificações que permaneçam pendentes além do limite esperado.

O agendador do Coolify não deverá ser considerado infalível. A persistência no PostgreSQL e os mecanismos de recuperação são obrigatórios.

## 13. Compartilhamento público

Permitir links públicos de eventos, sem necessidade de login.

O link deverá utilizar token aleatório seguro, ser somente de leitura e poder ser revogado pelo administrador.

Exibir:

- Nome do evento.
- Data e hora.
- Responsável.
- Programação.
- Versões das músicas.
- Artistas.
- Tons.
- Nomes dos ministros.
- Atribuições autorizadas.

Não expor emails, credenciais ou informações pessoais privadas.

A revogação deverá ter efeito imediato, sem depender de expiração de cache.

Também permitir páginas públicas individuais de músicas, mostrando versões e dados autorizados.

## 14. Estrutura inicial do banco de dados

Tabelas propostas:

- `user`
- `session`
- `account`
- `verification`
- `invitation`
- `song`
- `song_version`
- `external_song`
- `external_song_version`
- `user_song_preference`
- `user_instrument_tag`
- `event`
- `event_song`
- `event_minister`
- `event_assignment`
- `event_share`
- `event_history`
- `push_subscription`
- `notification_job`
- `notification_log`

As tabelas de autenticação deverão seguir o modelo exigido pelo Better Auth.

Utilizar migrations versionadas do Drizzle.

O modelo final deverá preservar snapshots históricos e impedir que alterações futuras no repertório modifiquem eventos anteriores.

### 14.1. Inscrições push

`push_subscription`:

- id
- user_id
- endpoint
- p256dh
- auth
- device_label opcional
- user_agent opcional
- created_at
- updated_at
- last_used_at
- revoked_at

### 14.2. Agendamentos

`notification_job`:

- id
- event_id
- user_id
- notification_type
- scheduled_at
- status
- idempotency_key
- sent_at
- error_message
- created_at
- updated_at

`notification_log`:

- id
- user_id
- event_id
- notification_type
- subscription_id
- status
- sent_at
- error_message

Adaptar o modelo se a solução de fila escolhida exigir outras estruturas.

Guardar chaves privadas VAPID e segredos somente em variáveis de ambiente ou armazenamento seguro no servidor. Nunca enviar a chave privada ao frontend.

As inscrições push são dados sensíveis de acesso a notificações: proteger endpoints e chaves, validar a propriedade da inscrição e impedir acesso entre utilizadores.

## 15. Cache e desempenho

Utilizar cache quando houver benefício real, sem comprometer segurança ou atualização dos dados.

Antes da implementação, pesquisar a documentação atual do Next.js correspondente à versão instalada.

Candidatos a cache:

- Listas do repertório oficial.
- Listas de músicas externas.
- Dados estáveis das músicas e versões.
- Páginas públicas de músicas.

Evitar cache partilhado ou persistente inadequado para:

- Sessões.
- Permissões.
- Preferências pessoais.
- Eventos em edição.
- Setlists em edição.
- Escalas.
- Atribuições.
- Inscrições push privadas.

Implementar invalidação centralizada após alterações relevantes.

A revogação de links públicos deverá ser imediatamente efetiva.

Não permitir que um utilizador receba dados privados de outro devido a cache incorreto.

O MiniSearch poderá utilizar um índice em memória no cliente ou um índice construído a partir de dados adequados, respeitando as permissões e evitando enviar dados privados desnecessários.

## 16. Interface e experiência mobile-first

A interface deverá ser pensada primeiro para telemóvel e depois adaptada a tablets e computadores.

Utilizar:

- Tailwind CSS.
- shadcn/ui.
- Impeccable.
- Tema claro e escuro.
- Navegação simples.
- Componentes reutilizáveis.
- Botões e áreas de toque adequados.
- Formulários compactos.
- Drag and drop adaptado a toque.
- Feedback de carregamento, erro e sucesso.

Criar uma experiência de instalação e ativação de notificações que seja fácil de compreender, especialmente para utilizadores que não tenham conhecimentos técnicos.

O utilizador deverá conseguir consultar rapidamente:

- Próxima escala.
- Data e hora.
- Instrumento ou atribuição.
- Setlist.
- Tons.
- Lembretes.
- Estado das notificações.

### 16.1. Validação dos formulários

Utilizar Zod como fonte de validação e React Hook Form para controlar o estado dos formulários.

Para campos como email, utilizar `user-invalid:` em vez de `invalid:` para evitar que um campo vazio seja apresentado como inválido apenas por receber foco e perder foco.

Exemplo:

`user-invalid:border-destructive user-invalid:ring-destructive/20`

As mensagens de erro deverão respeitar os estados de validação do React Hook Form. Um campo obrigatório vazio não deverá apresentar erro prematuro antes de o utilizador tentar submeter o formulário.

## 17. Organização do código

Estrutura sugerida:

`src/`

- `app/`
  - `(auth)/`
  - `(dashboard)/`
  - `eventos/`
  - `repertorio/`
  - `usuarios/`
  - `partilhar/`
  - `api/`
- `components/`
  - `ui/`
  - `layout/`
  - `events/`
  - `songs/`
  - `users/`
  - `assignments/`
  - `pwa/`
  - `notifications/`
- `lib/`
  - `auth/`
  - `db/`
  - `validations/`
  - `search/`
  - `cache/`
  - `push/`
  - `utils/`
- `services/`
- `actions/`
- `types/`

Criar também uma estrutura específica para o worker, caso seja necessário, mantendo a separação de responsabilidades.

Separar claramente:

- Interface.
- Validações.
- Regras de negócio.
- Acesso à base de dados.
- Cache.
- Autenticação.
- Notificações.
- Agendamento.
- Infraestrutura.

Utilizar Server Actions para operações internas e Route Handlers para endpoints públicos ou integrações que necessitem de HTTP.

Centralizar regras de negócio em serviços. Não duplicar regras importantes em componentes.

## 18. Documentação do código e do projeto

A documentação deverá ser produzida durante o desenvolvimento, acompanhando cada fase.

**Não deixar toda a documentação para o final.**

### 18.1. Regra de comentários no código

Utilizar comentários com moderação.

O objetivo dos comentários é explicar aquilo que não é evidente pela leitura do código, e não descrever cada instrução.

**Comentar quando:**

- Existir uma regra de negócio complexa ou pouco óbvia.
- Uma decisão arquitetural precisar de justificação.
- Existir uma solução alternativa devido a uma limitação técnica.
- Um comportamento depender de uma particularidade de navegador, sistema operativo ou serviço externo.
- Existirem efeitos colaterais importantes.
- Uma validação ou condição tiver uma razão que não seja evidente.
- Um trecho de código for especialmente sensível em termos de segurança.
- Existir uma solução temporária, workaround ou limitação conhecida.
- Um algoritmo ou processo complexo precisar de explicação.

**Não comentar quando:**

- A função tiver um nome que já explique claramente o que faz.
- O código for simples e direto.
- O nome de uma variável ou propriedade já for suficientemente descritivo.
- O comentário apenas repetir a instrução seguinte.
- O comentário explicar operações comuns e óbvias.
- O comentário apenas traduzir o código para português.

Exemplo de comentário desnecessário:

`// Busca o utilizador pelo ID`

`const user = await getUserById(userId);`

Exemplo de comentário útil:

`// A inscrição pode continuar no dispositivo após o logout; por isso, é necessário validar a associação ao utilizador antes de enviar notificações.`

Não exigir comentários em todas as funções, componentes, hooks ou ficheiros.

Preferir código claro, nomes descritivos, funções pequenas e boa organização em vez de comentários excessivos.

Não criar documentação redundante dentro do código quando a documentação de arquitetura ou de uma funcionalidade já explicar suficientemente o comportamento.

Comentários deverão ser mantidos atualizados. Remover comentários obsoletos quando o código mudar.

### 18.2. Documentação geral

Manter os seguintes documentos:

- `README.md`: apresentação do projeto, funcionalidades, tecnologias e instruções iniciais.
- `docs/ARCHITECTURE.md`: arquitetura geral, organização das pastas, responsabilidades e fluxo de dados.
- `docs/DATABASE.md`: estrutura da base de dados, tabelas, relacionamentos, índices e regras de integridade.
- `docs/AUTHENTICATION.md`: autenticação, sessões, convites, papéis e permissões.
- `docs/BUSINESS-RULES.md`: regras de negócio da aplicação.
- `docs/ENVIRONMENT.md`: variáveis de ambiente e configuração dos serviços.
- `docs/DEPLOYMENT.md`: instalação, configuração e deploy.
- `docs/INFRASTRUCTURE.md`: arquitetura da Vercel, VPS, Coolify, PostgreSQL e worker.
- `docs/NOTIFICATIONS.md`: funcionamento do Web Push e agendamentos.
- `docs/SECURITY.md`: decisões e procedimentos de segurança.
- `docs/TESTING.md`: como executar testes e quais cenários são cobertos.
- `docs/CHANGELOG.md`: histórico de alterações relevantes.
- `docs/PROJECT-STATUS.md`: estado atual do projeto e instruções para retomar o desenvolvimento.

Não criar documentos vazios ou genéricos. Cada documento deverá refletir o código realmente implementado.

### 18.3. Documentação por fase

Criar uma pasta `docs/phases/` com:

- `phase-01-foundation.md`
- `phase-02-authentication.md`
- `phase-03-repertoire.md`
- `phase-04-events-and-setlists.md`
- `phase-05-pwa-and-notifications.md`
- `phase-06-public-sharing.md`
- `phase-07-testing-and-production.md`
- `phase-08-advanced-membership.md`

Cada documento deverá conter:

1. Objetivo da fase.
2. O que foi efetivamente implementado.
3. Ficheiros criados e respetivas responsabilidades.
4. Ficheiros alterados e descrição das alterações.
5. Arquitetura e fluxo de funcionamento.
6. Alterações na base de dados e migrations.
7. Regras de negócio implementadas.
8. Segurança e permissões.
9. Dependências adicionadas ou modificadas e justificativa.
10. Variáveis de ambiente necessárias, sem revelar segredos.
11. Testes criados e comandos para executá-los.
12. Resultados dos testes.
13. Decisões técnicas e justificações.
14. Limitações conhecidas.
15. Pendências.
16. Próxima fase e dependências necessárias.

### 18.4. Documentação de APIs e serviços

Para cada Route Handler, integração ou serviço relevante, documentar:

- Finalidade.
- Método HTTP, quando aplicável.
- Parâmetros recebidos.
- Dados de entrada.
- Dados de saída.
- Validações.
- Autenticação necessária.
- Permissões exigidas.
- Possíveis erros.
- Efeitos na base de dados.
- Integrações externas utilizadas.

Quando fizer sentido, utilizar especificações OpenAPI para documentar endpoints HTTP.

### 18.5. Documentação das migrations

Cada alteração na base de dados deverá possuir uma migration versionada.

Documentar:

- O que mudou.
- Por que mudou.
- Quais tabelas foram afetadas.
- Se existe impacto sobre dados anteriores.
- Como aplicar a migration.
- Como proceder em caso de falha ou necessidade de reversão.

Não modificar manualmente a base de dados de produção sem uma migration correspondente.

### 18.6. Atualização contínua

Sempre que uma funcionalidade for criada ou alterada:

1. Atualizar o documento da fase correspondente.
2. Atualizar a documentação geral afetada.
3. Atualizar o README se a alteração modificar a instalação, utilização ou configuração.
4. Atualizar o changelog quando houver uma alteração relevante.
5. Verificar se os comandos e exemplos documentados continuam funcionando.

A documentação deverá corresponder à implementação real. Nunca afirmar que uma funcionalidade está concluída se estiver apenas parcialmente implementada.

### 18.7. Estado do projeto

O ficheiro `docs/PROJECT-STATUS.md` deverá conter:

- Fase atual.
- Última fase concluída.
- Funcionalidades concluídas.
- Funcionalidades em desenvolvimento.
- Pendências.
- Problemas conhecidos.
- Próximas tarefas.
- Últimas migrations.
- Últimas decisões arquiteturais.
- Instruções exatas para retomar o desenvolvimento.

Atualizar esse ficheiro ao final de cada sessão de desenvolvimento relevante.

### 18.8. Critério de conclusão de cada fase

Uma fase só poderá ser considerada concluída quando:

- O código estiver implementado.
- As validações estiverem funcionando.
- Os testes relevantes estiverem executados.
- As migrations estiverem criadas, quando necessárias.
- A documentação específica da fase estiver atualizada.
- A documentação geral estiver atualizada quando necessário.
- Não existirem pendências críticas escondidas.
- Os comandos de instalação, execução e teste estiverem documentados.

A documentação é uma entrega obrigatória de cada fase, não uma tarefa opcional.

## 19. Fases de desenvolvimento

### Fase 1: Fundação e infraestrutura

- Configuração do Next.js.
- TypeScript.
- Tailwind.
- shadcn/ui.
- Impeccable.
- PostgreSQL.
- Drizzle.
- Migrations.
- Estrutura inicial.
- Estratégia de cache.
- Manifest e fundação da PWA.
- Configuração da Vercel.
- Configuração da VPS e Coolify.
- Comunicação segura com PostgreSQL.
- Estrutura inicial do worker.
- Configuração de ambientes e segredos.
- HTTPS e configuração de produção.
- Backups.
- Documentação da fundação e infraestrutura.

### Fase 2: Autenticação e permissões

- Better Auth.
- Login por email e palavra-passe.
- Login Google.
- Papéis admin/user.
- Convites.
- Brevo.
- Sessões.
- Primeiro administrador.
- Proteção de rotas e operações.
- Testes de autorização.
- Revisão de segurança.
- Documentação da autenticação.

### Fase 3: Repertório

- CRUD do repertório oficial.
- Versões das músicas.
- Banco de músicas externas.
- Versões externas.
- Seleção de versões específicas.
- Prevenção de duplicados.
- Preferências de tons.
- Histórico e snapshots.
- MiniSearch.
- Invalidação de cache.
- Testes das regras de repertório.
- Revisão de segurança.
- Documentação do módulo.

### Fase 4: Eventos e setlists

- Criação e edição de eventos.
- Duplicação sem data.
- Tags pessoais de instrumentos.
- Atribuições definidas pelo administrador.
- Escala de ministros.
- Setlist numerado.
- Categorias especiais.
- Pesquisa nos dois bancos.
- Criação de música externa durante a montagem.
- Limites de músicas externas.
- Seleção de versões.
- Tons por evento.
- Drag and drop.
- Snapshots históricos.
- Pesquisa de membros.
- Invalidação de cache.
- Testes de permissões e regras.
- Revisão de segurança.
- Documentação do módulo.

### Fase 5: PWA e notificações

- Manifest completo.
- Service Worker.
- Instalação Android.
- Instalação iPhone pelo Safari.
- Tutorial de instalação adaptado ao dispositivo.
- Ativação de notificações.
- Inscrições por dispositivo.
- Web Push e VAPID.
- Notificação quando a escala for publicada.
- Lembrete 24 horas antes.
- Lembrete no dia do evento.
- Agendamento persistente no PostgreSQL.
- Cron Jobs no Coolify.
- Worker independente.
- Bloqueios e idempotência.
- Recuperação de falhas.
- Cancelamento e atualização de lembretes.
- Histórico de notificações.
- Monitorização.
- Testes em dispositivos reais.
- Testes de segurança.
- Documentação técnica e instruções para os membros.

### Fase 6: Compartilhamento público

- Links públicos de eventos.
- Tokens seguros.
- Páginas públicas de músicas.
- Revogação imediata.
- Proteção de dados privados.
- Testes de acesso.
- Revisão de segurança.
- Documentação do módulo.

### Fase 7: Testes, segurança e produção

- Testes de autenticação.
- Testes de permissões.
- Testes de convites.
- Testes de versões.
- Testes de duplicação.
- Testes dos limites de músicas externas.
- Testes de setlist.
- Testes de snapshots.
- Testes de cache e invalidação.
- Testes de notificações.
- Testes de idempotência e reagendamento.
- Testes de recuperação do worker.
- Testes de revogação.
- Testes em Android.
- Testes em iPhone.
- Testes de instalação PWA.
- Testes de funcionamento em segundo plano.
- Auditoria de dependências.
- Verificação de segredos.
- Revisão de permissões.
- Backups e recuperação.
- Monitorização.
- Deploy.
- Revisão da documentação geral.

### Fase 8: Funcionalidades avançadas (segunda fase do produto)

- Gestão avançada de membros.
- Classificação de instrumentos e vozes.
- Ministérios.
- Calendário mensal.
- Escalas mensais.
- Agenda pessoal.
- Substituições.
- Adicionar bulk de músicas com playlist do youtube ou spotify. E ao adicionar, verificar se estão todas certas.
- Músicas adicionadas com o Tom original
- Adicionar cifras das músicas pelo cifraclub, e verificação depois.
- Rodar impeccable polish, typeset, layout, colorize, critique, audit, animate, clarify, shape, adapt, optimize, harden, onboard e overdrive em todas as páginas (RODAR TUDO). O layout está muito simples, quero algo mais bonito e responsivo para mobile first e depois computadores.

## 20. Critérios de aceitação

A aplicação só deverá ser considerada pronta quando:

### 20.1. Autenticação

- O administrador conseguir convidar membros.
- O login por email e Google funcionar.
- As sessões respeitarem as durações definidas.
- As permissões forem verificadas no servidor.
- Não existirem acessos indevidos entre utilizadores.

### 20.2. Repertório

- Os dois bancos de músicas funcionarem independentemente.
- Uma música puder ter várias versões.
- O utilizador conseguir escolher a versão exata.
- O setlist guardar a versão selecionada.
- A pesquisa encontrar títulos, artistas e intérpretes.
- Os membros conseguirem configurar os seus tons preferidos.

### 20.3. Eventos

- Os administradores conseguirem criar e duplicar eventos sem copiar a data.
- O setlist aceitar no máximo 10 músicas numeradas.
- As categorias Oferta, Ceia e Pós Palavra funcionarem separadamente.
- Os limites de músicas externas forem validados no servidor.
- Os membros conseguirem configurar tags de instrumentos.
- O administrador conseguir definir as atribuições reais em cada evento.
- Tags pessoais não concederem automaticamente permissão de ministro.
- Os ministros conseguirem editar apenas o que lhes for permitido.
- A ordenação de músicas funcionar em ecrãs táteis.
- O histórico preservar os dados originais.

### 20.4. PWA e notificações

- A PWA puder ser instalada no Android.
- A PWA puder ser adicionada ao ecrã inicial do iPhone pelo Safari.
- O tutorial identificar o dispositivo e mostrar as instruções correspondentes.
- O utilizador conseguir ativar e desativar notificações.
- As notificações funcionarem com a aplicação fechada, dentro das limitações da plataforma.
- O membro receber uma notificação quando a escala for publicada.
- O membro receber um lembrete 24 horas antes.
- O membro receber um lembrete no dia do evento.
- Não forem enviados lembretes de eventos cancelados ou de membros removidos da escala.
- Não existirem notificações duplicadas.
- A alteração de data ou hora atualizar os agendamentos.
- O sistema suportar vários dispositivos por membro.
- As notificações não revelarem informações privadas.

### 20.5. Infraestrutura e segurança

- Os Cron Jobs funcionarem no Coolify.
- O worker funcionar independentemente da aplicação web.
- O PostgreSQL não estiver exposto publicamente.
- Os segredos não estiverem no código-fonte.
- As operações sensíveis forem protegidas.
- O processamento de notificações for idempotente.
- As falhas puderem ser recuperadas.
- Existirem logs sem exposição de segredos.
- Existirem backups e procedimentos de recuperação documentados.
- A aplicação puder ser instalada independentemente por outras igrejas.

### 20.6. Código e documentação

- O código estiver organizado e tipado.
- As regras de negócio estiverem centralizadas.
- Os comentários forem seletivos e relevantes.
- Não existirem comentários redundantes que apenas repitam o código.
- Cada fase tiver documentação correspondente.
- A documentação refletir o código realmente implementado.
- Os testes e comandos estiverem documentados.
- O estado do projeto estiver atualizado para permitir continuidade por outra IA ou desenvolvedor.

## 21. Diretrizes obrigatórias para a IA que vai implementar

1. Inspecionar o projeto existente antes de alterar qualquer coisa.
2. Não recriar funcionalidades que já estejam implementadas.
3. Seguir as regras de negócio deste documento.
4. Pesquisar na web durante o desenvolvimento, especialmente antes de utilizar bibliotecas, frameworks, APIs ou serviços.
5. Priorizar a documentação oficial do Next.js, React, Tailwind, shadcn/ui, Better Auth, Drizzle, PostgreSQL, Zod, Vercel, Coolify, Web Push e WebKit.
6. Confirmar que a documentação consultada corresponde às versões realmente instaladas.
7. Pesquisar soluções atuais quando houver dúvidas de arquitetura, incompatibilidades ou problemas técnicos.
8. Não adicionar dependências sem avaliar primeiro as dependências existentes.
9. Implementar cache quando houver benefício real, seguindo a documentação atual do Next.js.
10. Escrever código tipado, modular, reutilizável e fácil de manter.
11. Não depender apenas da interface para proteger permissões.
12. Centralizar regras de negócio nos serviços.
13. Criar migrations para alterações na base de dados.
14. Validar dados no servidor.
15. Criar testes para permissões, duplicação, versões, limites de músicas externas, notificações e agendamentos.
16. Desenvolver uma fase de cada vez.
17. Não iniciar a fase seguinte antes de concluir, testar e documentar a fase atual.
18. Utilizar Impeccable para orientar a identidade visual.
19. Não inventar regras de negócio quando houver ambiguidades; documentar as dúvidas.
20. Documentar decisões técnicas importantes e referências úteis consultadas.
21. Testar notificações em dispositivos Android e iPhone reais, não apenas em emuladores ou no ambiente desktop.
22. Não considerar uma notificação agendada como enviada até o serviço push confirmar o resultado do envio.
23. Não implementar agendamentos críticos em memória ou dependentes de uma sessão aberta no navegador.
24. Garantir que a revogação de uma inscrição push e a remoção de um membro da escala sejam respeitadas pelos próximos envios.
25. Manter a aplicação utilizável mesmo em navegadores que não suportem instalação PWA ou notificações push.
26. Produzir documentação específica durante cada fase, não apenas no final.
27. Atualizar `docs/PROJECT-STATUS.md` ao concluir cada fase e ao terminar sessões de desenvolvimento relevantes.
28. Utilizar comentários no código apenas quando acrescentarem contexto importante.
29. Não adicionar comentários a todas as funções, componentes, hooks ou variáveis.
30. Não comentar código óbvio nem repetir em comentários aquilo que os nomes e a implementação já explicam.
31. Priorizar código autoexplicativo e documentação externa para explicar arquitetura e funcionalidades completas.
32. Manter comentários atualizados e eliminar comentários que deixem de corresponder ao comportamento do código.
33. Ao concluir cada fase, apresentar um relatório com funcionalidades, ficheiros, migrations, testes, documentação, decisões e pendências.
34. Não avançar automaticamente para a fase seguinte: aguardar revisão e autorização.
35. Utilizar Coolify na VPS para os Cron Jobs de notificações.
36. Não utilizar GitHub Actions como mecanismo de agendamento das notificações.
37. Executar o worker num container separado, sem exposição pública desnecessária.
38. Restringir privilégios do worker e das credenciais de acesso à base de dados.
39. Implementar bloqueios, idempotência, recuperação de falhas e monitorização.
40. Tratar a segurança como requisito permanente em todas as fases, e não como tarefa final.
41. Nunca expor credenciais, tokens, inscrições push ou dados pessoais nos logs.
42. Não considerar um deploy ou uma execução do Cron Job como prova de que a funcionalidade está correta: verificar os resultados efetivos.

## 22. Prioridade do produto

A primeira versão deverá priorizar:

1. Autenticação e permissões.
2. Repertório oficial e versões.
3. Músicas externas e versões.
4. Eventos.
5. Setlists.
6. Escalas e atribuições.
7. PWA instalável.
8. Notificações automáticas e lembretes.
9. Compartilhamento público.
10. Testes, segurança e documentação completa.

A gestão avançada de membros e ministérios ficará para uma segunda fase.

## 23. Princípios finais de qualidade

- Segurança acima da conveniência.
- Código simples, organizado e tipado.
- Arquitetura modular.
- Regras de negócio centralizadas.
- Validação no servidor.
- Permissões verificadas no servidor.
- Comentários apenas quando realmente acrescentarem contexto.
- Documentação atualizada por fase.
- Testes antes de considerar uma fase concluída.
- Infraestrutura monitorizada e recuperável.
- Nenhuma funcionalidade crítica dependente de o utilizador manter a aplicação aberta.

O resultado esperado é uma aplicação simples de utilizar no telemóvel, com repertório organizado, escalas claras, notificações confiáveis e código bem estruturado, seguro e documentado, sem comentários excessivos.
