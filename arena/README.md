# Kaisen X

Hero shooter 3D multiplayer, 4 contra 4, no navegador. Projeto de fã independente e gratuito: não há pagamento nem anúncio. A Loja usa só diamantes ganhos jogando.

## Rodar

```bash
cd arena
npm install
npm start          # o endereço aparece no terminal (porta 80, ou 8090 se ela não puder ser usada)
npm test
```

A porta muda com `PORT=8090 npm start`. O mesmo processo serve o jogo e as partidas (WebSocket em `/ws`). O treinamento e as partidas contra bots rodam inteiros no navegador, mas os arquivos precisam vir de um servidor: abrir o `index.html` direto do disco não funciona.

## Controles

| Ação | Teclado e mouse | Toque |
|---|---|---|
| Andar | WASD | arrastar no lado esquerdo |
| Mirar | mouse | arrastar no lado direito |
| Ataque básico | clique | botão vermelho (arraste para mirar) |
| Recarregar | R (ou sozinho, quando o pente acaba) | botão ao lado do ataque, com os tiros que restam |
| Pular | Espaço | botão de seta |
| Habilidades 1, 2 e 3 | Shift, E, F (ou botão direito) | botões em arco |
| Suprema | Q | botão maior do arco |
| Trocar personagem | H | menu de pausa |
| Gesto | G | botão com a mão, no alto à esquerda |
| Placar / pausa | Tab / Esc | botões no canto |
| Tela cheia | botão ao lado das configurações, na pausa ou em Gráficos | o mesmo |

Em tela cheia, Esc abre a pausa e segurar Esc sai dela no Chrome e no Edge; nos outros navegadores Esc faz as duas coisas. No iPhone o navegador não oferece tela cheia para jogos: o botão ensina a criar o ícone na Tela de Início, que abre o jogo assim. Dentro de outra página, como o artefato, depende de ela permitir. O código está em `client/src/fullscreen.js`.

No toque, a mira trava no inimigo visível que passar perto dela, a câmera o acompanha e o ataque básico dispara sozinho quando ele está ao alcance. Arrastar o dedo solta a trava, com um pouco de resistência. A trava, a força dela e o disparo mudam nas configurações. Os ajustes finos ficam em `TUNE`, em `client/src/aimlock.js`. Teclado e mouse não têm trava.

Os botões de toque mudam de lugar, tamanho e opacidade em Configurações, na aba Controles. A qualidade da imagem fica na aba Gráficos, com cinco predefinições, limite de quadros e cada opção em separado.

## Internet e desempenho

Em Configurações, aba Conexão:

| Opção | O que muda |
|---|---|
| Envio de dados: Economia | 10 atualizações por segundo em vez de 20, comandos em grupos de 4 |
| Envio de dados: Normal | 20 por segundo, comandos em pares |
| Envio de dados: Resposta mais rápida | cada comando sai na hora |
| Movimento dos outros | quanto a imagem dos outros espera: automática, menor atraso ou mais estável |
| Mostrar dados da conexão | resposta, oscilação, atraso da imagem e KB por segundo |
| Usar modo leve | gráficos no mínimo, economia de dados e movimento mais estável, com um toque |

Sem mexer em nada, o jogo já mede a conexão e ajusta o atraso da imagem, e o servidor manda menos atualizações para quem não está dando conta de recebê-las. Os números ficam em `client/src/net/clock.js`, `client/src/net/options.js` e `server/pace.js`. O formato das fotos do mundo está em `shared/codec.js`: mudar a ordem dos campos pede subir `PROTOCOL`.

As telas de carregamento duram 3 segundos além do necessário, de propósito (`HOLD` em `client/src/loading.js`). Nesse tempo os modelos chegam, os efeitos são desenhados uma vez por trás (`client/src/warm.js`) e a conexão é medida.

## Lobby

O jogo abre no lobby, com as seções Jogar, Personagens, Loja, Personalização, Passe, Amigos, Equipe, Perfil e Configurações. O que cada uma já faz está em `docs/ATUALIZACAO-02.md`. Os personagens 13 a 28 estão em `docs/PERSONAGENS-13-A-28.md`, os 29 a 39 em `docs/PERSONAGENS-29-A-39.md`, o 40, com o passe dele, em `docs/PERSONAGEM-40-E-PASSE.md`, e o 41, com o balanceamento geral, em `docs/PERSONAGEM-41-E-BALANCEAMENTO.md`.

Antes do lobby a pessoa cria uma conta com nome e senha, ou entra na que já tem, e o aparelho continua com ela aberta. Contas de antes das senhas, ligadas só ao navegador, ganham nome e senha sem perder nada. Trocar a senha e sair ficam em Perfil, Conta. Sem e-mail, não há como recuperar uma senha esquecida. O artefato, que não tem servidor, abre direto no lobby. Detalhes em `docs/CONTAS.md`.

Para incluir uma seção, crie um arquivo em `client/src/lobby/sections/` com `id`, `label`, `icon`, `title`, `rig` e `render(app, lobby)` e registre em `SECTIONS`, em `client/src/lobby/lobby.js`.

**Amigos e equipe**: procure pelo nome completo ou pelo identificador e mande um pedido. Só amigos podem ser chamados para a equipe, de até 4 pessoas. Quem lidera começa a partida, e quem estiver no lobby ou no treino vai junto, do mesmo lado.

## Modos de jogo

| Modo | Como se vence |
|---|---|
| Conquista do Altar (o modo original, antes chamado "Domínio") | controlar o altar no centro até 100 pontos |
| Dominação | somar 150 pontos com três áreas, ou estar na frente aos 8 minutos |
| Escolta | levar o relicário mais longe que o adversário; as equipes trocam de papel na metade |
| Combate em Equipe | 30 eliminações, ou estar na frente aos 8 minutos |
| Captura do Estandarte | levar o estandarte inimigo até o lugar do seu 3 vezes, ou estar na frente aos 8 minutos |
| Última Equipe | rodadas sem renascer, com uma barreira que fecha; a primeira equipe com 4 rodadas |
| Ranqueada | um dos seis modos acima, sorteado, com banimentos, escolha em ordem e Elo |
| Treinamento | sozinho, sem fim: alvos, medidor de dano e opções na pausa |

Todos, menos o Treinamento, são de 4 contra 4 e bots completam as vagas. Na partida rápida o jogo procura pessoas primeiro: passados 8 segundos sem chegar ninguém, os bots entram um a um, e quem chegar depois fica com o lugar de um deles, mesmo com a partida em andamento. Se todos confirmarem o personagem, ela começa em 3 segundos. Os tempos são `CALM`, `EACH` e `GO`, em `server/lobby.js`. Sala com código espera a contagem inteira antes de completar, ou começa na hora se quem criou estiver sozinho e confirmar. Dá para jogá-los em partida rápida, em sala com código ou contra bots, sem servidor. "Qualquer modo" entra na sala que tiver mais gente.

A Ranqueada tem fila própria e não aceita quem chega depois do cara ou coroa. As regras, os graus, os diamantes e o passe de batalha estão em `docs/RANQUEADA-E-PASSE.md`.

## Mapas

| Mapa | Como é | Recomendado para |
|---|---|---|
| Distrito Urbano | cidade japonesa à noite: avenida, duas ruas de comércio, prédios em que se entra, garagem de três andares e metrô por baixo da praça | Dominação, Captura do Estandarte |
| Complexo Industrial | usina com passarelas em duas alturas, oficina, administração, pátio de contêineres, canal e galeria de serviço subterrânea | Escolta |
| Centro de Treinamento | arena com arquibancadas, ginásio, casa de simulação, pista de obstáculos, piscina, vestiários e corredor técnico | Combate em Equipe, Última Equipe, Treinamento |
| Santuário Suspenso | arquipélago no céu: mosteiro no alto, vila embaixo, jardim, dois santuários e uma gruta por dentro das ilhas; dá para cair | Conquista do Altar |

Cada mapa mede cerca de 236 x 124 m e **serve para os seis modos**; a Ranqueada sorteia entre todos. O desenho e as medidas estão em `docs/MAPAS-GRANDES.md`. A escolha aparece em Jogar, abaixo do modo. Sem escolha, vale o recomendado. O navegador baixa só o mapa da partida.

## Onde fica cada coisa

```
shared/     regras do jogo, iguais no servidor e no navegador
  characters/   um arquivo por personagem: atributos, ataque e 4 habilidades; as passivas ficam em passives.js
  sim/          partida, comportamentos das habilidades, bots
  modes/        um arquivo por modo: regras, tempos, pontuação e metas dos bots
  maps/         um arquivo por mapa (metade descrita, metade espelhada) e o catálogo em index.js
  cosmetics.js  catálogo de cosméticos e regras do inventário
  config.js     tempos gerais, tamanho das equipes, câmera
server/     HTTP + WebSocket, salas, validação, contas (accounts.js), amizades e equipes (social.js) e gravação (store.js)
data/       contas dos jogadores, criada pelo servidor (fora do git e do zip)
client/     cena 3D, animações, efeitos, sons, interface
  src/maps/     como cada mapa aparece: céu, luz, texturas e construções
  src/modes/    como cada modo aparece: cena, marcadores e textos do painel
  src/lobby/    lobby: cenário, navegação e uma seção por arquivo
  src/net/      ligação permanente com o servidor
  assets/characters/   modelos .glb e retratos
tools/      gerador dos modelos a partir das imagens de referência
tests/      simulação, rede e conteúdo
```

O servidor decide tudo (posição, acerto, dano, recarga). O navegador só envia comandos e prevê o próprio movimento.

## Mudanças comuns

**Mudar o nome de um personagem**: edite `shared/characters/names.js`, o único arquivo com os nomes. Quem não estiver lá aparece como "Personagem 0X". Os identificadores internos não mudam.

**Ajustar uma habilidade**: edite os números no mesmo arquivo (`damage`, `cooldown`, `radius`, `range`...). `name`, `desc` e `icon` também saem dali.

**Trocar uma habilidade**: mude o `behavior` para outro que exista em `shared/sim/behaviors.js` ou, para movimento, em `MOBILITY` de `shared/physics.js`. Som e animação ficam em `client/src/audio.js` e `animations/character0X.js`. Os efeitos dos personagens 01 a 04 estão em `fx.js`; os dos demais, em `effects/character0X.js`. Armas que aparecem na mão durante o golpe estão em `props.js`. A quarta habilidade é sempre a suprema.

**Mudar o jeito de um personagem se mexer**: os campos `gait`, `temper`, `run`, `reload` e `fidgets` do arquivo dele em `client/src/animations/`. O motor de movimento está em `client/src/motion/` e `client/src/animator.js`; veja `docs/ANIMACOES.md`.

**Usar um modelo 3D próprio**: substitua `client/assets/characters/character0X.glb`. O arquivo precisa ter uma única malha com pele, olhar para +Z, medir cerca de 1,8 m e trazer estes 17 ossos sem rotação na pose de descanso: `hips spine chest neck head` e, para `L` e `R`, `upperArm lowerArm hand upperLeg lowerLeg foot`. Com outro esqueleto, ajuste `BONES` em `client/src/animator.js`.

**Adicionar um personagem**: crie a definição e registre em `shared/characters/index.js`; crie as animações e registre em `client/src/animations/index.js`; acrescente sons em `audio.js`, ícones em `icons.js` e um arquivo em `effects/`, registrado em `effects/index.js`. `npm test` acusa o que faltar, menos os efeitos.

**Ajustar um modo**: os números ficam em `RULES`, no começo de cada arquivo de `shared/modes/`.

**Adicionar um cosmético**: uma linha em `ITEMS`, em `shared/cosmetics.js`, e o desenho dele com o mesmo id: `client/src/cosmetics/` para pegadas, chegadas, eliminações e miras, ou `client/src/animations/extras.js` para apresentações e gestos. Os personagens não mudam. Para a imagem do catálogo, acrescente o item em `tools/capturas.mjs` e rode com o servidor ligado. `npm test` acusa o que faltar. Acessórios ainda não têm desenho.

**Escolha de personagem**: `client/src/select.js` (tela da batalha, usada também pela Ranqueada em `client/src/draft.js`), `Showroom.setLine` (a equipe em cena), `Match.choose` e `Match.hurry` (quem já confirmou e começo antecipado). A lista de Personagens fica em `client/src/lobby/sections/heroes.js`. Detalhes em `docs/ESCOLHA-DE-PERSONAGEM.md`.

**Elo, draft e passe**: `shared/rank.js` (graus, ganhos e perdas), `shared/draft.js` (tempos, banimentos e ordem), `shared/season.js` e `shared/pass.js` (passe). Detalhes em `docs/RANQUEADA-E-PASSE.md`.

**Chamada**: cinco vitórias abrem uma luta para libertar um personagem. Regras e arquivos em `docs/CHAMADA.md`.

**Honra, moedas e preço dos personagens**: tudo em `shared/honor.js`: `HONOR` (vitória, sequência, derrota), `COINS`, `PRICE`, `ROAD` (recompensas do caminho) e `STARTERS` (quem já vem liberado). Com `const FREE = true`, todos saem liberados, menos os que são prêmio da Ranqueada (`hero`, em `RANKS`, de `shared/rank.js`; hoje, a Hana no Grau 3), e o nível 1 do passe dá diamantes no lugar do personagem. Hoje é `false`: personagem novo entra bloqueado e o caminho cresce 500 sozinho.

**Megumi e as invocações grandes**: a ave e o colosso estão em `shared/sim/beasts.js`; uma habilidade com `vow: true` só é interrompida pela morte de quem a prepara. Detalhes em `docs/PERSONAGEM-03-REFEITO.md`.

**Cena de MVP**: quem ganha sai de `shared/mvp.js`; cada personagem tem a sua cena em `client/src/mvp/scenes/`. Um personagem novo precisa de uma. Tabela das cenas e como fazer: `docs/MVP.md`.

**Contas**: regras de nome e senha em `shared/login.js`, senhas e freio de tentativas em `server/secret.js`, contas em `server/accounts.js`, tela em `client/src/door.js`.

**Ranking global**: `Accounts.standings()` e `Accounts.ranking()` em `server/accounts.js` põem todas as contas em ordem de honra; a tela é `client/src/lobby/sections/ranking.js`. Empates dividem a posição, a lista vem de 50 em 50 e se atualiza a cada 20 s com a tela aberta. Só vão os dados públicos (nome, personagem, cartão, grau e honra).

**Formação**: a honra de cada personagem e as cinco recompensas ficam em `shared/formation.js`; os nomes das peças, em `shared/formation-items.js`. Uma skin de raridade `rare` vira sozinha a recompensa de 1.000 do personagem. Detalhes em `docs/FORMACAO.md`.

**Voo e passivas**: o dano extra no ar e a altura máxima ficam em `flight`, em `shared/config.js`; os números e textos das passivas, em `shared/characters/passives.js`, e as regras, em `shared/sim/passives.js`. Tabela completa em `docs/VOO-E-PASSIVAS.md`.

**Ritmo da luta**: vida, dano, curas, golpes de perto, pentes e recargas saem de `shared/characters/pace.js`, que multiplica as fichas de todos de uma vez. Explicação em `docs/RITMO-E-EFEITOS-DE-SKIN.md`.

**Equilíbrio**: `node tools/balance.mjs run medida.jsonl 300` joga centenas de partidas de bots em todos os modos e mapas, e `node tools/balance.mjs show medida.jsonl` mostra vitórias, dano e cura de cada personagem. O acerto individual fica em `TRIM`, em `shared/characters/pace.js`.

**Somar uma tela de carregamento**: `client/assets/loading/screen05.webp`, `ARTS` em `client/src/loading.js`, o número no sorteio de `client/index.html` e uma linha `.a5{object-position:...}` em `client/style.css`.

**Trocar a logo**: os arquivos ficam em `client/assets/logo/` (180, 192, 512 e 48 pontos, sem transparência, mais a versão com margem para o Android). O nome embaixo do ícone está em `client/index.html` e `client/app.webmanifest`.

**Reflexos e brilho de um mapa**: `shine` (textura e força), `floor` (texturas do chão em y = 0, que espelham) e `glow` (força do brilho) no arquivo do mapa em `client/src/maps/`.

**Adicionar uma recompensa**: um item com `prize(...)` em `ITEMS`, com o texto da meta e o que ela conta (`n` partidas, `w` vitórias, `k` eliminações, `a` assistências, `heal`, `obj` em segundos, ou uma das contas em `METERS`, em `shared/record.js`). Ícones, molduras e cartões se desenham em `client/src/cosmetics/badges.js`; título é só texto.

**Adicionar uma skin**: ponha a folha com as quatro vistas em `tools/reference/skins/characterNN.tipo.png`, escreva a construção dela em `tools/outfits/characterNN_tipo.py` (as peças prontas estão em `common.py`) e rode `python3 tools/build_skins.py characterNN.tipo`. Saem o modelo e o retrato em `client/assets/skins/`. Depois, uma linha `skin(...)` com a raridade em `ITEMS`, em `shared/cosmetics.js`; tipo novo pede também uma linha em `KINDS`, com o nome e o conjunto. Raridades, preços em diamantes e conjuntos estão em `docs/SKINS-RARIDADES-E-CONJUNTOS.md`. Também serve um `.glb` próprio com os 17 ossos descritos acima. A loja, a personalização, o lobby e as partidas pegam a skin nova sozinhos. Skin Rara, Épica ou Lendária precisa também de um tema em `client/src/effects/skins.js`; `npm test` avisa se faltar.

**Adicionar um modo**: crie o arquivo em `shared/modes/` (o contrato está no topo de `index.js`), registre em `MODES`, ponha os dados dele em `layouts` de cada mapa e os mapas em `FOR`, em `shared/maps/index.js`, crie a vista em `client/src/modes/` e um ícone com o mesmo nome em `icons.js`. `npm test` acusa o que faltar.

**Adicionar um mapa**: descreva a metade da equipe 0 em `shared/maps/map0X.js` com as peças de `kit.js`, registre em `CATALOG` e `FOR`, desenhe em `client/src/maps/map0X.js`, registre em `LOOKS`, em `client/src/world.js`, e ponha uma imagem de 288 x 186 em `client/assets/maps/`. `npm test` confere simetria, chão, paredes, caminhos e arquivos.

**Refazer os modelos**: `pip install numpy pillow scipy` e `python3 tools/build_characters.py`; os personagens 11 a 41, com `python3 tools/build_cast.py`; as skins, com `python3 tools/build_skins.py`. As imagens estão em `tools/reference/`. Para comparar com a folha: `node tools/compare.mjs pasta character01.casual flat`.

**Modelos com encaixe fino** (personagens 1 a 39 e 41): `python3 tools/refit.py 1 2 …`. `fit.py` alinha as vistas da folha, leva a malha até o contorno nas quatro vistas e refaz a pintura peça por peça; `pieces.py` tem mão, calçado, rosto e mechas tirados do desenho; `sheets.py` prepara as folhas finas de `tools/reference/fine/`. A ficha de cada personagem é uma linha de `SPEC`, em `refit.py`. `build_characters.py` e `build_cast.py` já chamam o encaixe para quem tem ficha. Para conferir: `node tools/compare.mjs <pasta> 1,2,…`.

## Hospedar na Square Cloud

`bash tools/pacote.sh` cria `dist/arena-squarecloud.zip` e `dist/artefato/` (sem servidor, para a página de teste). Para internet fraca há o `dist/arena-squarecloud-leve.zip`, de cerca de 1 MB: `server/start.js` baixa do GitHub os arquivos grandes na primeira vez que liga, confere cada um e guarda. Ele depende de o repositório continuar público e só é criado com `client/assets` já enviado. No painel, crie uma aplicação nova e envie o zip. A porta vem da plataforma e as dependências são instaladas lá. O servidor dá endereço próprio a cada versão do código (`/v-…`) e a cada modelo ou imagem (`/a-…`, ver `server/page.js`), então o cache da hospedagem e o do navegador nunca misturam versões; quem está com a página aberta vê o aviso "Saiu uma versão nova" e só precisa recarregar. O endereço sai de `SUBDOMAIN` em `squarecloud.app`; se já estiver em uso, troque e gere o zip de novo.

**Contas dos jogadores**: ficam em `data/accounts.json`, dentro da aplicação (`DATA_DIR` muda a pasta). Antes de enviar uma versão nova, baixe essa pasta pelo gerenciador de arquivos do painel e confira depois se ela continua lá. Apagar a aplicação apaga as contas.

## Limites conhecidos

- As passarelas de grade da usina não têm parapeito, de propósito: dá para saltar delas. Telhados muito altos e o lado de fora das arenas são fechados por barreiras invisíveis.
- Os 41 modelos foram reconstruídos a partir das imagens de referência, porque não havia arquivos 3D. As mãos são simples e o rosto não tem animação.
- O corpo a corpo, a Lança Perfurante e a Palma Trocada valem contra o que está na tela, até 250 ms no passado. Os projéteis não: com ping alto é preciso mirar à frente do alvo.
- As salas ficam na memória do servidor; reiniciar encerra as partidas e desfaz as equipes. As amizades ficam.
- O equilíbrio foi medido com bots. Personagens que dependem de mira ou combinação difícil podem render mais nas mãos de gente.
- A camuflagem do personagem 07 é feita na tela: o servidor continua enviando a posição dele a todos.
- Na Forma Colossal, o personagem 08 cresce só na aparência; a área que recebe tiros continua a mesma.

## Antes de reenviar para a hospedagem

Contas, amizades, honra e moedas ficam na pasta `data/`, que não vai no zip. Baixe uma cópia de `data/accounts.json` antes de cada reenvio e confira se ela continua lá depois.
