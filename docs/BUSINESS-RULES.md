# Regras de Negócio

## Repertório

- Dois bancos independentes: Oficial e Externas (`song.bank`), apresentados no repertório em blocos expansíveis com descrição do papel de cada banco, pesquisa e filtros de tags aplicados a ambos.
- Cada música tem várias versões/gravações; cada versão pode ter nome e intérprete opcionais, tom, BPM, cifra e links de mídia YouTube, YouTube Music e Spotify (pelo menos um obrigatório), com URLs http(s) até 2048 caracteres. A cifra é um link separado para tocar.
- Tom original, BPM e cifra são preenchidos por versão (incluindo a primeira) e copiados para o resumo da música para listagens e pesquisas; versões existentes anteriores a esta organização receberam esses valores automaticamente a partir da música.
- A primeira versão é criada apenas com o link e recebe o nome predefinido `Original`.
- O mesmo link não pode repetir-se na mesma música.
- Cada utilizador escolhe o seu tom preferido por música; a preferência é individual e privada.
- Tom original é opcional ao criar/editar/importar músicas; na falta de preferência pessoal, é usado ao adicionar ao setlist quando definido.
- Cifra do CifraClub é opcional e pode ser marcada como verificada manualmente ao criar, editar ou importar músicas; cada item da importação tem a sua própria opção. Na criação, a cifra é preenchida uma única vez na primeira versão e copiada para o resumo da música.
- BPM (batidas por minuto) é opcional, inteiro entre 20 e 400; é guardado na música e copiado como snapshot para o setlist. Músicas externas criadas diretamente no evento também aceitam BPM opcional.
- Tons aceites: `C`, `C#`, `Db`, `D`, `Eb`, `E`, `F`, `F#`, `Gb`, `G`, `Ab`, `A`, `Bb`, `B`.
- O repertório permite filtrar por tags, tom (preferido, original ou da versão), última vez cantada e ordenar por título ou última utilização.
- Tags de músicas pertencem à organização principal, são geridas por administradores em `/admin/configuracoes` e associadas às músicas por líderes ou administradores. O repertório filtra por uma ou várias tags e a pesquisa inclui o nome das tags.
- A última vez cantada de uma música é derivada de eventos finalizados com data até hoje, usando o snapshot do setlist; nunca é guardada na música.
- O preview de mídia no repertório, no setlist dos eventos, no histórico e nas páginas públicas de eventos e músicas só carrega YouTube ou Spotify depois de o utilizador clicar, usando URLs validadas e iframes permitidos pela CSP; links não suportados continuam a abrir diretamente.
- Novo evento usa o horário predefinido da organização (configurável em `/admin/configuracoes`) quando não duplica outro evento.
- A configuração inicial do admin é um guia com passos derivados dos dados reais, conclui-se automaticamente quando todos os passos estão cumpridos e pode ser reaberta; depois de reaberta manualmente, não volta a fechar sozinha até ser concluída de novo.
- A exportação CSV do repertório inclui uma linha por música, tags e dados da primeira versão; a importação CSV aceita `titulo`, `artista` e `versao_url` e campos opcionais de tom, cifra e cifra verificada. Exportação, importação CSV e impressão têm rate limit por utilizador.

## Eventos

- Eventos podem ser do tipo `service` ou `meeting`; reuniões escolhem um tipo entre Reunião Extraordinária ou Reunião Mensal, com Ensaio Técnico opcional (nunca Extraordinária e Mensal em simultâneo; apenas admins/líderes criam).
- Reuniões podem ter um sumário em blocos (Título, Subtítulo, Parágrafo, Citação e Lista), opcional, mostrado no detalhe do evento, histórico e link público. Ao guardar um sumário novo ou alterado, todos os membros da organização e suborganização e admins master recebem a notificação `event_meeting_summary`; guardar o mesmo conteúdo não reenvia.
- Reuniões não têm equipa nem atribuições; apenas setlist.
- A equipa aceita o participante fixo `Convidado(a)` sem conta, podendo existir uma escala só com convidados.
- Ao marcar `Convidado(a) sem conta` no formulário de equipa, a seleção de membro da organização fica bloqueada e a seleção anterior é limpa; volta a ficar disponível depois de guardar o convidado ou desmarcar a opção.
- Tons disponíveis incluem maiores e menores; nas listas os menores aparecem abaixo dos maiores.
- Convites recentes podem ser limpos por admin com registo de auditoria.
- Nome obrigatório, data obrigatória (`AAAA-MM-DD`), hora opcional (`HH:MM`), responsável opcional, estado `draft` ou `finalized`.
- Apenas administradores criam/editem dados administrativos, equipa, estado e duplicação.
- Duplicar copia nome, responsável, membros, atribuições e setlist, mas nunca a data; exige nova data e avisa se já existir evento nessa data.

## Escalas e permissões contextuais

- O administrador escala membros e define os instrumentos/funções reais de cada um no evento, podendo selecionar várias tags de instrumentos e habilidades e acrescentar `Outro instrumento` com texto livre.
- Escalas publicadas (`finalized`) são visíveis para todos os utilizadores autenticados na Agenda, Home, Eventos e detalhe do evento, mesmo sem estarem escalados; a atribuição pessoal fica em destaque. Rascunhos (`draft`) ficam restritos a administradores.
- `isMinister` é uma permissão contextual por evento, não um papel global.
- Administradores, líderes e admin master podem adicionar/remover músicas, escolher tons e reordenar o setlist diretamente.
- Ministros autorizados podem propor alterações ao setlist (adicionar, remover, alterar tom ou reordenar), mas ficam pendentes em `event_setlist_review` até aceitação de um líder, administrador ou admin master; rejeitar repõe o snapshot anterior e aprovar sincroniza notificações. Ao propor, administradores, líderes e admin masters recebem notificação; ao aceitar ou rejeitar, o autor do pedido recebe a decisão.
- Ao enviar uma sugestão de louvor, líderes, administradores e admin masters recebem notificação; quando a sugestão é adicionada ao repertório ou eliminada por um líder, o autor recebe notificação. Pedidos de adesão por link notificam líderes, administradores e admin masters e enviam email; aprovação e rejeição enviam email ao candidato. A substituição de um membro avisa o membro substituído; a remoção da organização e a anonimização enviam email ao membro.
- Tags pessoais de instrumentos do perfil não concedem permissão nem definem a escala.

## Setlist e limites

- Até 10 músicas numeradas, mostradas em 4 posições por defeito com expansão opcional até 10.
- Linhas de música do setlist adaptam as ações para uma segunda linha em ecrãs pequenos, mantendo o título legível.
- Categorias especiais fora da numeração: Oferta, Ceia e Pós Palavra, máximo 1 cada.
- Músicas externas:
  - numeradas + Oferta somadas: máximo 1 externa;
  - Ceia: máximo 1 externa;
  - Pós Palavra: máximo 1 externa;
  - total máximo: 3 externas por evento.
- Os limites são validados no servidor dentro de transação com bloqueio do evento e também na política partilhada.
- O setlist guarda o snapshot de título, artista, versão, tom e BPM; a cifra e os links de mídia da versão selecionada são lidos do repertório atual, pelo que alterações posteriores aparecem no detalhe do evento e no link público sem mudar o tom do evento.
- O tom é obrigatório ao adicionar uma música ao setlist do evento, tanto em músicas existentes como em novas externas.
- Não é permitida a mesma música repetida no setlist do evento (por música de origem, URL da versão ou título + artista).

## Indisponibilidade por evento (Bloco E)

- A indisponibilidade é sempre registada para um evento específico (`member_unavailability`), sem intervalos que afetem outros eventos.
- Pode marcar indisponibilidade qualquer membro escalado no evento, ministro ou não, desde que o evento esteja publicado e não tenha passado.
- O membro pode desmarcar e voltar a estar disponível enquanto não tiver sido substituído. Depois de o admin o substituir, a indisponibilidade fica marcada como substituída e o membro já não pode voltar a marcar disponibilidade nem indisponibilidade para esse evento.
- O admin vê o aviso de indisponível na equipa, pode substituir por outro membro que não esteja indisponível, e a substituição envia `member_available` aos administradores e `event_updated` à nova equipa.
- Ao marcar indisponibilidade num evento publicado futuro, os administradores, líderes e admins master recebem `member_unavailable` com push; ao desmarcar ou substituir recebem `member_available`. O payload não inclui motivo clínico nem detalhe pessoal.
- Cancelar o evento cancela jobs pendentes de disponibilidade. Remover o membro da equipa limpa a indisponibilidade e resolve o aviso pendente.

## Snapshots históricos

- Cada item do setlist guarda snapshot de título, artista principal, nome e intérprete da versão, link, tom, banco de origem, posição e categoria.
- Alterações ou exclusões futuras no repertório não alteram eventos já realizados.
- O setlist guarda também o BPM no snapshot, visível no repertório, no evento, no histórico, na home e nas páginas públicas.
- `/historico` mostra eventos finalizados com os snapshots, separados por Eventos, Reuniões e Ensaios, agrupados por mês e com contagem por grupo; eventos com reunião e ensaio técnico aparecem nas duas categorias.
- Clicar num snapshot abre `/historico/[id]`, uma vista de leitura do evento finalizado com equipa, atribuições e setlist, equivalente ao link público. Rascunhos não ficam acessíveis por esta rota.
- Na Agenda, eventos com data anterior ao dia atual aparecem marcados como passados e ficam depois dos próximos eventos no mês. Quando o mês já passou ou não tem eventos futuros, é mostrada a secção "Próximas escalas" (ou "Próximos eventos" para administradores) com os eventos a partir do dia atual.
- Rascunhos nunca contam como eventos passados, mesmo que a data já tenha passado.
- Em `/eventos`, eventos passados aparecem depois dos próximos, com chip "Passado", e o clique abre o detalhe do histórico (`/historico/[id]`). Eventos de hoje, futuros e rascunhos continuam a abrir `/eventos/[id]`.

## Avatares e diretório de membros

- Cada membro tem um avatar de músico em SVG, guardado em `user_avatar`; sem configuração guardada é usado o avatar padrão.
- O editor em `/perfil/avatar` percorre Cabeça, Cabelo, Chapéu, Acessórios, Roupa, Ténis e Instrumento, com pré-visualização em tempo real, opções visuais, cores, `Surpreender-me`, `Repor padrão` e guardar explícito.
- O avatar aparece no menu lateral, no botão de conta móvel, na página inicial, no perfil e no diretório de membros.
- `/membros` lista os membros associados ao ministério ativo (organização principal ou suborganização), com avatar, nome, papel e tags de instrumentos; `/membros/[id]` mostra o perfil desse membro dentro do mesmo ministério, incluindo data de adesão e instrumentos, e nunca expõe o email.
- O email de outros membros não é incluído nas consultas nem na interface do diretório. O próprio membro pode abrir o editor a partir do seu perfil ou do seu cartão em `/membros`.
- Cada membro pode definir uma descrição curta opcional com até 100 caracteres em `/perfil`; aparece na homepage, no diretório e no perfil de membro, e é exportada com os dados pessoais.
- O avatar pode ser sorteado no editor e é guardado com morph visual para o perfil; a animação é desativada quando o dispositivo pede movimento reduzido.

## Página inicial e sugestões (Bloco L)

- Na organização principal, a página inicial funciona como hub: apresenta o avatar, as suborganizações com o respetivo papel e ferramentas, os atalhos da organização e os blocos transversais de aviso, dízimos e ofertas e presença online. Não mostra ensaios nem sugestões de louvores.
- Cada suborganização tem um tipo de ministério explícito (`worship`, `diaconate`, `kids` ou `other`), configurável em `/admin/membros` e `/admin/organizacoes`, independente do nome. Os ensaios e as sugestões de louvores só aparecem nas suborganizações do tipo Louvor (`worship`). Na organização principal e nos restantes tipos, a navegação, a página inicial, a rota `/ensaios` e as ações de sugestões ficam indisponíveis.
- Cada suborganização tem também um ícone selecionável entre um conjunto de ícones predefinidos (`music`, `heart`, `kids`, `users`, `book`, `mic`, `sparkles`, `handheart`, `church`), usado na lista de suborganizações da página inicial e nas configurações. O tipo e o ícone das suborganizações existentes são preenchidos na migração a partir do nome, e depois podem ser alterados pelo administrador.
- Os ensaios extraordinários no contexto de Louvor escolhem participantes entre os membros dessa suborganização.
- Líderes/admins podem publicar um aviso na página inicial da organização; todos os membros o veem.
- O admin define até 10 opções de dízimos e ofertas (nome do método e dados/descrição), com três opções padrão. Cada opção exige método e dados; opções incompletas não são guardadas nem aparecem na página inicial.
- Qualquer membro no contexto de Louvor pode sugerir louvores com título, artista, link e nota; as sugestões recentes ficam visíveis nesse contexto, até 50 mais recentes com scroll interno e contagem total.
- Líderes e admins podem adicionar uma sugestão ao repertório com o formulário de nova música pré-preenchido; links do YouTube, YouTube Music e Spotify são detetados automaticamente para o campo de mídia correspondente. Ao guardar a música, a sugestão de origem é apagada na mesma transação e deixa de aparecer na página inicial.
- Líderes e admins podem apagar qualquer sugestão ou apagar todas as sugestões, com confirmação e registo de auditoria, apenas no contexto de Louvor. O autor pode apagar a própria sugestão.
- A página inicial de Louvor mostra os ensaios fixos e extraordinários, incluindo o estado de substituição dos fixos, e o quadro vazio com ligação para `/ensaios`.
- Presença online: o heartbeat atualiza `user_presence.last_seen_at` a cada 45 segundos enquanto a página está visível; a contagem dos últimos 2 minutos é visível para todos e os nomes apenas para líderes e admins.
- Temas por utilizador são guardados apenas no dispositivo (`localStorage`), não na base de dados, e incluem esquemas completos para claro e escuro: Verde-água, Azul, Violeta, Rosa, Âmbar, Ardósia e OLED/Off-white.

## Convites por link (Bloco K)

- Líderes, administradores e admin master podem criar, revogar, aprovar e rejeitar convites por email ou link; apenas administradores e admin master podem convidar novos administradores.
- Um link de convite é reutilizável e ilimitado, válido por 1 hora e revogável a qualquer momento; o token só é mostrado na criação e a base guarda apenas o hash SHA-256.
- Quem se registar pelo link escolhe nome, email e palavra-passe e fica em `pending_member`; não consegue entrar até um admin aprovar. A aprovação cria a conta e adiciona como `member`; a rejeição remove o pedido.
- Convites por email continuam a criar acesso imediato.
- Criação e utilização do link têm rate limit e auditoria (`invite_link.create/revoke`, `member.approve/reject`).

## Organizações e papéis (Bloco G)

- A organização principal é o tenant (igreja, banda ou projeto). Suborganizações agrupam áreas como Louvor, Diaconia ou Kids e não têm admin próprio.
- Cada organização/suborganização tem módulos ativos; a navegação e o acesso às rotas respeitam esses módulos. Início está sempre ativo.
- Papéis na organização principal: `admin`, `leader`, `minister` e `member`. Admin master é global, vê e gere todas as organizações e suborganizações, pode atribuir esse papel, pode ser associado a qualquer suborganização como membro e pode mostrar ou ocultar a sua presença como membro em cada organização principal. Ocultar mantém o acesso global e as associações às suborganizações; admins e admin masters visíveis aparecem na lista de membros e nas suborganizações a que pertencem.
- Admin gere membros, papéis, convites, auditoria e configurações. Líder e admin gerem eventos, repertório oficial, partilha e importação. Ministro mantém permissão contextual no setlist. Membro comum só consulta o que está publicado.
- A organização tem duas logos: a pequena aparece no computador e a grande no telemóvel, com fallback entre ambas quando só uma está definida. O admin pode inverter as cores de cada logo separadamente por tema (nunca, só no tema escuro, só no tema claro ou em ambos); a opção aplica-se apenas a essa logo na navegação e nas páginas públicas e não altera o favicon nem os emails.
- O admin pode ocultar o nome da organização no cabeçalho, deixando apenas a logo na aplicação e nas páginas públicas; o nome continua nos títulos, emails e metadados. O favicon é usado apenas como favicon e não substitui a logo.
- A criação de uma nova organização principal exige admin master e é feita num diálogo modal aberto pelo botão `Nova organização` em `/admin/organizacoes`, `/admin/membros` e `/admin/master`.
- Os metadados das páginas autenticadas usam o nome, a logo grande (com fallback para a pequena) e o favicon da organização ativa.
- Um utilizador pode pertencer a várias organizações principais; a organização ativa é escolhida no menu.
- Os dados existentes pertencem à organização principal inicial criada na migração.

## Ensaios (Bloco H)

- Ensaios fixos são semanais (`weekday` + hora) e só líderes/admins os criam, editam ou cancelam.
- Ensaios extraordinários têm data e hora e podem ser criados por ministros, líderes e admins; podem substituir temporariamente um ensaio fixo.
- Um ensaio fixo substituído por um extraordinário com data futura aparece riscado com a descrição e data do extraordinário até essa data passar.
- Ensaios fixos são definidos por dia/hora e os lembretes vão apenas para membros escalados em eventos desse dia na suborganização do ensaio; ensaios extraordinários podem selecionar membros a notificar, notificando todos os membros dessa suborganização quando a seleção fica vazia. Notificações de substituição, alteração e cancelamento seguem as mesmas regras e ficam limitadas aos membros da suborganização, validadas no worker.

## Partilha pública e privacidade

- O link público só pode ser criado para eventos finalizados e é revogável de imediato.
- O token em claro é mostrado apenas uma vez na criação. A base de dados guarda apenas o respetivo hash SHA-256; ao recarregar a página o administrador só pode revogar ou gerar um novo link.
- O QR code é gerado localmente a partir de `NEXT_PUBLIC_APP_URL` e só aparece no momento da criação do link.
- O endpoint `/partilhar/eventos/[token]/calendario.ics` devolve 404 para token inválido, evento não finalizado, cancelado ou partilha revogada. Eventos sem hora são exportados como dia inteiro e o fuso é `Europe/Lisbon`.
- Um evento finalizado pode ser cancelado, mas não reaberto. O cancelamento remove-o da partilha pública, cancela lembretes e alterações pendentes e notifica os membros atualmente escalados.
- Ações administrativas sensíveis ficam registadas em `audit_log`, sem tokens, palavras-passe, chaves, corpos de email ou dados de push. A retenção por omissão é de 365 dias.
- Os registos de notificações e jobs em estados terminais são apagados após 90 dias por omissão; jobs pendentes ou em processamento nunca são apagados.
- As sugestões de louvores ficam guardadas até serem apagadas pelo autor, por líderes ou administradores, ou até serem adicionadas ao repertório.
- Cada membro pode exportar os seus dados pessoais em JSON em `/perfil`, incluindo perfil, avatar, tags, ministérios, preferências musicais, participações em eventos, inscrições push, sugestões e última presença. A anonimização administrativa exige confirmação explícita e mantém apenas o ID para integridade do histórico e da auditoria.
- A página pública `/privacidade` descreve finalidades, dados tratados (incluindo o avatar de músico), presença online, sugestões, dados locais/offline, armazenamento de imagens, subcontratantes, prazos e contacto do responsável.
