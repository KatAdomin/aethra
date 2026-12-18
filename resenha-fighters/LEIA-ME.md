# Resenha Fighters (teste)

Jogo de luta 2.5D em Three.js com o lutador **Gustavo** (modelo em `assets/midnight.glb`). Independente do Aethra:
tudo fica nesta pasta.

## Rodar
```
cd resenha-fighters
python3 -m http.server 8000
```
Abra http://localhost:8000 (no celular, use o IP do PC na mesma rede; jogue com a tela deitada).

## Controles
| Ação | Celular | Teclado |
|---|---|---|
| Andar / defender (para trás) | direcional ◀ ▶ | A/D ou ← → |
| Pular / agachar | direcional ▲ / ▼ | W/↑ · S/↓ |
| Correr (corrida rápida) | dois toques rápidos para frente e segure; soltou, para | idem |
| Combo de socos: jab esquerdo → direto de direita → soco para cima | SOCO 3× | J ou Espaço |
| Chute giratório no avanço | SOCO, SOCO, CHUTE | J, J, K |
| Soco para cima carregado | ▼ ▼ rápido + SOCO | S, S, J |
| Tapa (o outro reage com a mão no rosto) | para trás + SOCO bem rápido | A/← + J |
| Chute espartano (parado/andando) · varrido (agachado) · voador ascendente (correndo) | CHUTE | K |
| Lata de energético (cai onde o oponente estava) · laser (agachado) | MAGIA | L |
| Patinete elétrico que vem por trás e atravessa o mapa | ▼ ▼ ◀ + MAGIA (rápido) | S S A + L |
| Chamar o Helper (só no modo 1v1 c/ Helper) | HELPER | I |

**Barra de magia em níveis.** Cada golpe normal que acerta enche um pouco a barra embaixo da vida. 3 golpes = nível 1
(barra roxa, "1" na frente), mais 4 = nível 2 (azul), mais 4 = nível 3 (verde com raios). Cada especial pede um nível e,
ao ser usado, gasta o pedaço da barra daquele nível (3, 4 ou 4 golpes). A barra vale a partida inteira e no treino fica sempre cheia.

**Vida e fúria.** Cada lutador tem 160 de vida (antes eram 100), então as lutas duram mais. A barra continua indo de cheia
a vazia. Quando um lutador fica com menos de 10% da vida, ele entra em **FÚRIA**: a barra fica vermelha e pulsando, aparece
a etiqueta "FÚRIA!" ao lado do nome, ele solta labaredas vermelhas pelo corpo e todo golpe dele (normal ou especial) causa
50% a mais de dano (`VIDA_MAX`, `FURIA_LIMITE` e `FURIA_DANO` no começo do `js/game.js`).

| Nível | Gustavo | Marcos | Pietro | David |
|---|---|---|---|---|
| 1 | Lata de energético (MAGIA) | Perna de cachorrinho (MAGIA) | Faixa de judô que amarra e puxa (MAGIA) | Barrigada: tapas na barriga e vômito de fogo, que queima de novo 1 s depois (MAGIA) |
| 2 | Patinete (▼ ▼ ◀ + MAGIA) | Corrida-raio (▼ ▼ + MAGIA) | Espinha gigante que estoura (agachado + MAGIA) | Letícia: corre e fica batendo no oponente; se ele bate nela, ela foge (◀ ◀ + MAGIA) |
| 3 | Laser (agachado + MAGIA) | Voadora de fogo (correndo + MAGIA) | Laser branco da mão, que deixa lento (▼ ▼ + MAGIA) | Ringue: agarrão; se pega, cinemática no ringue com pulo de barriga do alto do poste (▼ ▼ + MAGIA). Se erra, gasta o nível 3 |

**Marcos** usa todos os movimentos básicos e golpes do Gustavo (as animações são compartilhadas, o esqueleto é o mesmo),
mas tem especiais próprios:

| Especial do Marcos | Celular | Teclado |
|---|---|---|
| Puxa a perna de um cachorrinho de bloco, estica como um arco e atira (agachar desvia) | MAGIA | L |
| Corre para frente e para trás feito um raio numa área curta, acertando várias vezes | ▼ ▼ + MAGIA | S S + L |
| Voadora pegando fogo: mais rápida, mais longa e mais forte | correndo + MAGIA | D D (segura) + L |
| Pausa | botão II | Esc |

Na abertura cada lutador entra caminhando ou dançando (sorteado), e quem vence a luta dança no final.
Defender usa a animação de defesa; o chute varrido só é defendido agachado. Os especiais usam a barra de magia
em níveis (veja abaixo). No nocaute o perdedor voa para trás e cai, e o vencedor esfrega as mãos.

O modelo não tem animação de pulo nem de agachado parado: o pulo é feito por física com a pose do andar agachado,
e o agachado parado é um quadro congelado dessa mesma animação.

## Modos
No menu, **JOGAR** pisca a tela em branco e abre a tela de modos: a lista fica à esquerda (arraste para cima e para baixo,
use a rodinha ou ↑ ↓; toque no modo em foco para entrar) e à direita fica o logo e um lutador que entra, faz um movimento e para,
diferente para cada modo.
- **História** e **Multiplayer**: em breve (aparecem bloqueados).
- **Treino**: escolha só o seu lutador; o boneco é ele mesmo com outra cor, na Arena de Teste. Vida volta sozinha,
  contador de combo e dano; o boneco pode ficar PARADO, DEFENDER ou LUTAR.
- **Batalha livre** abre três opções no meio da tela:
  - **1v1**: a luta padrão contra o CPU, melhor de 3 rounds de 60 s.
  - **2v2**: você escolhe dois lutadores e o CPU também (pode repetir o mesmo; o repetido vem com outra cor). Quando um cai,
    o parceiro entra pulando pelo canto e a luta continua; o round acaba quando os dois de uma dupla caem. No tempo esgotado
    ganha a dupla com mais vida somada. O HUD mostra o parceiro e a vida dele embaixo da barra de magia.
  - **1v1 c/ Helper**: você escolhe seu lutador e depois o seu Helper. O botão HELPER (tecla I) gasta uma carga: o Helper cai do céu
    onde você está, solta a magia de nível 1 dele (lata, perna de cachorrinho, faixa de judô ou barrigada de fogo) e vai embora voando.
    São 2 cargas, e cada uma volta em 10 s (as bolinhas ao lado do nome mostram a recarga). O CPU ganha um Helper sorteado e também usa.

Todos os golpes e magias ficaram mais rápidos (`RAPIDEZ` e `RAPIDEZ_MAGIA` em `js/game.js`).

## Online (matchmaking)

Em **Modos → ONLINE** você escolhe seu lutador (skins valem) e cai na tela online:

- **Partida rápida**: entra na fila e o servidor junta você com a próxima pessoa que estiver procurando.
- **Criar sala privada**: o servidor dá um código de 4 letras; o amigo digita o código e clica **ENTRAR**.
- Fim de luta: **REVANCHE** (começa outra quando os dois pedem), **NOVO OPONENTE** ou **MENU PRINCIPAL**.
  Se o outro sair ou cair no meio da luta, você ganha por W.O.

Como funciona: os dois navegadores rodam a mesma luta, quadro a quadro (60 por segundo), com a mesma semente
de sorteio. Cada um manda só os próprios comandos, que valem alguns quadros depois de apertados (o "atraso").
- **Conexão direta (WebRTC):** o servidor só apresenta um jogador ao outro; a luta vai direto de um aparelho
  para o outro, sem dar a volta no servidor. Se a rede não deixar (alguns 4G/Wi-Fi de empresa), passa pelo servidor.
- **Atraso que se ajusta:** o ping entre os dois é medido 4 vezes por segundo, e o atraso acompanha a internet dos
  dois (subindo na hora quando piora e descendo devagar quando melhora).
- **Sem travar por pacote perdido:** cada mensagem repete os comandos que o outro ainda não confirmou.
- **Sem engasgo:** quem está adiantado desacelera de leve, em vez de congelar esperando e depois pular.
- Embaixo da tela aparece: ping · atraso em quadros · "direto" ou "via servidor".
- A cada meio segundo os dois comparam um resumo da luta; se algo desviar, quem está à direita se ajusta.

No online a pausa não para a luta: só abre o botão **SAIR DA PARTIDA**.

O servidor fica em `servidor/` (Node.js + pacote `ws`). Ele entrega o próprio jogo e faz o matchmaking.
Para subir na SquareCloud, gere o ZIP com `python3 tools/pacote-squarecloud.py` e envie o
`ResenhaFighters-SquareCloud.zip` (instruções em `servidor/LEIA-ME.txt`). O jogo fica em
`https://SEU-SUBDOMINIO.squareweb.app` e o online conecta sozinho nesse mesmo endereço; de outra cópia do jogo,
coloque o endereço em **ONLINE → Servidor**. Para testar em casa: `cd servidor && npm install && PORT=8080 npm start`.

## Elenco
Gustavo, Marcos, Pietro e David, mais o quadrado "?" que sorteia. As vagas "EM BREVE" estão prontas para novos
modelos: basta adicionar uma entrada em `ELENCO` e colocar o número dela em `GRADE` (`js/game.js`). O modelo precisa ter as mesmas animações
(veja os nomes usados em `ATAQUES`, `MAGIAS` e na classe `Lutador` em `js/game.js`).

### Skins
Quando o lutador no cursor tem skins, aparece o botão **★ SKINS** embaixo da grade (teclado: **L** ou **E**). Os quadradinhos
viram as skins dele: a primeira é a padrão. Escolher uma skin confirma o lutador e a grade volta ao normal; **◀ LUTADORES** volta sem escolher.
Lutador sem skin: o botão não aparece. A skin luta igual ao lutador de origem (mesmos golpes, especiais e helper); só muda o modelo.
Skins atuais: **Gustavo Maid** (`assets/gustavo_maid.glb`), **Gustavo Pikachu** (`assets/gustavo_pikachu.glb`), **Marcos Papa-léguas** (`assets/marcos_papaleguas.glb`), **Pietro Zé Porrinha** (`assets/pietro_zeporrinha.glb`) e **David Bowser** (`assets/david_bowser.glb`). Para adicionar outra: coloque o `.glb` (mesmo esqueleto) em `assets/`,
registre em `EXTRAS` com `usa: 'lutador_de_origem'` e crie uma entrada em `ELENCO` com `modelo` do lutador de origem,
`visual` (o nome em `EXTRAS`), `skinDe` (o número do lutador de origem) e `skin` (o nome no quadradinho).

Efeitos próprios de cada skin (campo `fx` em `ELENCO`):
- **Gustavo Maid**: lata rosa, coração gigante no lugar do patinete, laser rosa com corações.
- **Gustavo Pikachu**: lata amarela, laser vira um raio em zigue-zague.
- **Marcos Papa-léguas**: atira uma dinamite (explode no oponente) no lugar da perna; fumaça quando corre e no Flash.
- **Pietro Zé Porrinha**: faixa verde, seringa gigante sai do chão no lugar da espinha, laser branco azulado.
- **David Bowser**: fogo mais vermelho, a Letícia vem com casco de tartaruga e, no ringue, ele vira no ar e cai de costas com o casco de espinhos.

## Telas
- **Menu principal**: JOGAR, COMO JOGAR e TELA CHEIA à esquerda, descrição embaixo e um lutador grande à direita sobre pinceladas de tinta.
- **Galeria**: toque no selo RESENHA FIGHTERS no canto inferior direito do menu. Escolha um lutador e ele cai numa plataforma
  à esquerda; à direita ficam todas as animações dele (toque para trocar), o botão GIRAR (fica girando enquanto anima) e a
  velocidade (0.5× a 2×). Arrastar o lutador gira ele na mão. Animações que andam para longe ficam presas no lugar.
- **Modos**: veja acima. O lutador da direita é 3D de verdade (cena própria em `Modos` dentro de `js/game.js`).
- **Seleção**: grade no centro, retrato grande de cada lado, nome em placa e faixas de texto correndo em cima e embaixo.
  As etapas dependem do modo (`PASSOS`): seu lutador (cursor laranja 1P), o parceiro ou o Helper, e o oponente (cursor azul CPU)
  e o parceiro dele. No 2v2 e no Helper, fichinhas embaixo do retrato mostram quem já foi escolhido.
  O "?" sorteia. VOLTAR/Esc volta uma etapa; na primeira, volta para a tela de modos.
- **Mapas**: prévia grande do cenário no meio da tela (com nome, descrição e setas ◀ ▶) e a fila de miniaturas na horizontal embaixo,
  com a opção de sortear no fim. Toque para ver, toque de novo (ou LUTAR!) para confirmar. A revanche usa o mesmo mapa.
- **VS**: os dois lutadores frente a frente, "VS" pintado no meio, nome e magia de cada um. Toque para pular.

Mapas disponíveis: **Arena de Teste** (neon, com régua no chão), **Laje da Resenha** (fim de tarde com churrasqueira e
varal de lâmpadas), **Praia ao Pôr do Sol** (mar animado, coqueiros e quiosque) **Quadra da Escola** (futsal à noite,
alambrado e grafite), **Feira de Domingo** (barracas de lona e caixotes de fruta), **Posto 24 Horas** (madrugada, bombas,
conveniência e carros passando), **Estação do Metrô** (plataforma de azulejo e trem passando direto), **Campo de Várzea**
(terrão no fim da tarde com pipas no céu) e **Arraial da Resenha** (festa junina com bandeirinhas e fogueira). Todos, menos a Arena de Teste, ficam em `js/mapas.js`; para criar outro, adicione uma entrada em `MAPAS_EXTRAS`
com `id`, `nome`, `desc` e `criar(grupo)` (que pode devolver um objeto com `atualizar(dt, tempo)` para animar o cenário).

As imagens dos lutadores nessas telas são geradas na hora a partir do próprio modelo 3D (`gerarArtes` em `js/game.js`),
então um lutador novo ganha retrato automaticamente.

## Arquivo único para baixar
`python3 tools/arquivo-unico.py ResenhaFighters.html` gera um HTML só (~19 MB) com tudo dentro: abre direto
no navegador do computador ou do celular, sem servidor e sem internet (só a fonte do título vem de fora).

## Personagens
`assets/midnight.glb` é o Gustavo (com todas as animações); `assets/marcos.glb` (Marcos) traz só as animações
de arco (`Archery_Shot_1/2/3`) e `assets/pietro.glb` (Pietro) só as de feitiço (`Charged_Spell_Cast`, `Charged_Spell_Cast_1`, `Resenha_teste`); `assets/david.glb` (David) traz as dele (`Barriga_D_`, `Agarr_o_D_`, `Agarrao_D__Erro`, `Pulo_D_`, `Caminhada_D_` para a entrada e a própria `mage_soell_cast_6`). A Letícia e o ringue são feitos com formas simples no código (`criarLeticia`, `criarRingue`). Na hora de carregar, eles recebem também todas as animações do Gustavo, que funcionam
nele porque os ossos têm os mesmos nomes. Para outro lutador com o mesmo esqueleto: coloque o `.glb` em `assets/`,
registre-o em `EXTRAS` no fim de `js/game.js` e adicione uma entrada em `ELENCO` com `modelo: 'nome'`.

## Lata e patinete
`assets/lata.glb` (lata da magia) e `assets/patinete.glb` (patinete elétrico do golpe ▼ ▼ ◀ + MAGIA) são modelos à parte,
carregados depois do lutador. Se não carregarem, o jogo usa uma lata e um patinete simples feitos em código.
Eles vieram com texturas de 2048 px; para ficarem leves no celular foram reduzidos com
```
python3 tools/encolher-glb.py original.glb assets/patinete.glb 512
```

## Modelo e animações
`assets/midnight.glb` é o modelo do Gustavo com todas as animações juntas. As animações novas que chegarem em outro
arquivo com o mesmo esqueleto podem ser copiadas para ele com `tools/juntar-animacoes.py`:
```
python3 tools/juntar-animacoes.py assets/midnight.glb novo.glb assets/midnight-junto.glb
```
(só as animações com nome que ainda não existe são copiadas).
