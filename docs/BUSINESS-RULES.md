# Regras de Negócio

## Repertório
- Dois bancos independentes: Oficial e Externas (`song.bank`).
- Cada música tem várias versões/gravações; a versão pode ter nome e intérprete opcionais, link obrigatório `http(s)` e máxima de 2048 caracteres.
- A primeira versão é criada apenas com o link e recebe o nome predefinido `Original`.
- O mesmo link não pode repetir-se na mesma música.
- Cada utilizador escolhe o seu tom preferido por música; a preferência é individual e privada.
- Tom original é opcional ao criar/editar/importar músicas; na falta de preferência pessoal, é usado ao adicionar ao setlist quando definido.
- Cifra do CifraClub é opcional e pode ser marcada como verificada manualmente.
- Tons aceites: `C`, `C#`, `Db`, `D`, `Eb`, `E`, `F`, `F#`, `Gb`, `G`, `Ab`, `A`, `Bb`, `B`.

## Eventos
- Nome obrigatório, data obrigatória (`AAAA-MM-DD`), hora opcional (`HH:MM`), responsável opcional, estado `draft` ou `finalized`.
- Apenas administradores criam/editem dados administrativos, equipe, estado e duplicação.
- Duplicar copia nome, responsável, membros, atribuições e setlist, mas nunca a data; exige nova data e avisa se já existir evento nessa data.

## Escalas e permissões contextuais
- O administrador escala membros e define a atribuição real de cada um no evento.
- `isMinister` é uma permissão contextual por evento, não um papel global.
- Administradores e ministros autorizados podem adicionar/remover músicas, escolher tons e reordenar o setlist desse evento.
- Tags pessoais de instrumentos do perfil não concedem permissão nem definem a escala.

## Setlist e limites
- Até 10 músicas numeradas.
- Categorias especiais fora da numeração: Oferta, Ceia e Pós Palavra, máximo 1 cada.
- Músicas externas:
  - numeradas + Oferta somadas: máximo 1 externa;
  - Ceia: máximo 1 externa;
  - Pós Palavra: máximo 1 externa;
  - total máximo: 3 externas por evento.
- Os limites são validados no servidor dentro de transação com bloqueio do evento e também na política partilhada.
- O tom é obrigatório ao adicionar uma música ao setlist do evento, tanto em músicas existentes como em novas externas.
- Não é permitida a mesma música repetida no setlist do evento (por música de origem, URL da versão ou título + artista).

## Snapshots históricos
- Cada item do setlist guarda snapshot de título, artista principal, nome e intérprete da versão, link, tom, banco de origem, posição e categoria.
- Alterações ou exclusões futuras no repertório não alteram eventos já realizados.
- `/historico` mostra eventos finalizados com os snapshots.
