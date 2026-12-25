# Hora de dar tchau

O prólogo (três dias e a manhã de sábado), o Capítulo 1 (a viagem, os gatos e a fazenda) o Capítulo 2 (a fuga da fazenda, o vilarejo vazio e o reencontro com a mãe) e o Capítulo 3 (a viagem com a mãe, o cachorro, a tempestade e a despedida), em uma história só, sem telas no meio.

Jogo narrativo low poly em primeira pessoa, para navegador (PC e celular).
Não precisa instalar nem compilar: só servir a pasta por HTTP.

```bash
cd kim
python3 -m http.server 8000     # depois abra http://localhost:8000
```

Abrir o `index.html` com duplo clique não funciona, porque o navegador bloqueia módulos em `file://`. Para isso existe a versão para baixar (abaixo).

## Controles

| Ação | PC | Celular |
|---|---|---|
| Andar | WASD ou setas | joystick à esquerda |
| Olhar | mouse | arrastar no lado direito |
| Interagir / avançar fala | E (ou clique) | botão com o nome da ação / toque |
| Correr | Shift | botão » |
| Chutar / passar | botão esquerdo / direito | botões Chutar e Passar |
| Girar um objeto na mão | arrastar o mouse | arrastar o dedo |
| Guitarra | setas ← ↓ ↑ → | tocar na trilha da nota |
| Quiz | clique ou teclas 1–4 | toque |
| Skate (usar / guardar, onde dá) | F | botão do skate |
| Inventário e notas | I | bolsa no canto |
| Pausar | ESC | botão no canto |

Para testar a interface de celular no PC, use `http://localhost:8000/#toque`.

## Onde editar

| Quero mudar… | Arquivo |
|---|---|
| Diálogos, narrações, tarefas, descrições dos objetos | `js/content/`: `dialogos.js` (primeiro dia), `capitulo1.js` (segundo), `capitulo2.js` (terceiro), `final.js` (sábado), `viagem.js` (Capítulo 1), `fazenda.js` (a fazenda) `fuga.js` (Capítulo 2) `vilarejo.js` (segunda metade do Capítulo 2) e `cap3.js` (Capítulo 3) |
| Itens do inventário (nome, descrição, desenho) | `ITENS` em `js/content/final.js` |
| Perguntas do quiz (3 grupos, uma sorteada de cada) | `js/content/perguntas.js` |
| Ordem das cenas e o que aparece no menu Cenas | `js/scenes/index.js` |
| O que acontece em cada cena | `js/scenes/`: `c01…c13` (primeiro dia), `k1_*` (segundo), `k2_*` (terceiro) `f1…f3` (sábado) e `v1…v7` (Capítulo 1; `v0_comum.js` tem o skate e a estrada; da fazenda: `v5` campos e porteira, `v6` exploração, fazendeiro e fuga, `v7` celeiro e segundo andar) e `x0…x3` (Capítulo 2: `x0_fuga` peças em comum, `x1` noite e sucata, `x2` manhã, ração e bomba, `x3` distração, estouro e estrada; `vigia.js` é a patrulha do fazendeiro; segunda metade: `y0_vazio` vozes e ansiedade, `y1` estrada que seca, `y2` vilarejo e desmaio, `y3` a mãe) e `z0…z7` (Capítulo 3: `z0_comum` a mãe, o cachorro e os gatos acompanhando, itens e lanterna; `z1` manhã, `z2` postes, mercado e estação, `z3` ponte, `z4` vilarejo colorido, coreto e nublado, `z5` tempestade e passarela, `z6` casa, `z7` despedida, viagem e último abrigo) |
| Cidadezinha: casas, posto, hospital e o que há em cada um | `js/world/cidade.js` (os prédios saem de `predio.js`) |
| Estrada e floresta | `js/world/estrada.js` e `floresta.js` (plantas em `natureza.js`) |
| Os campos, a fazenda e o interior | `js/world/campos.js`, `fazenda.js` e `celeiro.js` |
| A fazenda de noite e de manhã, a escada, os potes de ração | `js/world/fazenda2.js` e `sitio.js` |
| Controle do gato (andar, correr, pular, miar) | `js/core/gatinho.js` |
| A estrada seca, o vilarejo, o abrigo | `js/world/estradaseca.js`, `vilarejo.js` e `abrigo.js`; casas velhas, ruínas e tudo que reflete e quebra ficam em `velho.js` (`quebravel` cria a peça; todo vidro, espelho ou metal polido perto do Kim precisa passar por ela) |
| Os bichos da fazenda | `js/world/bichos.js` (um `Rebanho` por espécie; eles pastam, andam, deitam e olham o Kim sozinhos) |
| Os gatos e a bolsa | `js/world/gatos.js` |
| Kim no skate, visto de fora | `js/world/viajante.js` |
| A casa revirada do sábado | `js/world/revirada.js` |
| Partidas de futebol (tempo, times, dificuldade) | `js/core/futebol.js` (os números ficam em `DIFICULDADE`, no começo do arquivo) |
| Música e notas da guitarra | `js/core/violao.js` |
| Personagens (roupas, cabelo, cores) | `js/world/pessoas.js` |
| Cenários e móveis | `js/world/` |
| Luz e cor de cada lugar | chamadas `ambiente`, `sol` e `grade` no arquivo do cenário |
| Sons e músicas (tudo sintetizado) | `js/core/audio.js` |

## Como funciona

- **Cenas** (`scenes/`) são funções `async` lidas de cima para baixo: `await d.falar(...)`, `await d.narrar(...)`, `await d.espera(2)`.
- **Diretor** (`core/director.js`) cuida de falas, transições, câmera e esperas, e respeita a pausa.
- **Missões** (`core/missoes.js`): cada tarefa diz o que exige antes (`requer`), o que impede pular etapas.
- **Progresso** (`core/save.js`) é salvo no navegador a cada cena e a cada tarefa concluída, junto com o inventário (`core/inventario.js`).
- **Vida**: a barra só aparece quando Kim está machucado; a seringa recupera, pelo inventário. Não há morte.
- **Notas**: textos encontrados (`anotar`, em `core/inventario.js`) ficam numa parte do inventário e podem ser relidos.
- **Escolha da floresta**: `save.dados.rumo` guarda `voltar` ou `seguir`; a cena do outro caminho se encerra sozinha. Na fazenda, `nGatos()` lê isso: 1 gato (`voltar`) ou 2 (`seguir`). Ao terminar, `save.dados.gatos` guarda quantos eram.
- **Barulho no celeiro**: `barulho()` em `v7_celeiro.js`. Andar soma devagar, correr soma muito, parar abaixa; no limite, ou encostando, um bicho acorda e só volta a dormir com silêncio.
- **Fuga de 30 segundos**: o relógio não para no tombo, mas sempre sobra tempo de chegar na portinha. Se acabar, o trecho recomeça.
- **Patrulha** (`scenes/vigia.js`): o fazendeiro sorteia a próxima parada, desvia dos obstáculos (`core/rota.js`), só enxerga na frente dele e sem nada no meio. Pego: Kim perde um terço da vida (nunca chega a zero) e acorda na cama, com o que já juntou.
- **Chaves**: se Kim sai sem pegá-las, um gato as traz na cena `sucata`. O jogo confere o item `chaves`, não a rota.
- **Modelos** são gerados por código; não há arquivos de modelo, textura ou áudio.
- `dev/modelos.html` mostra os personagens isolados (`?q=kim`, `?q=todos`).

## Versão para baixar

A cada entrega, gere também o jogo em um único arquivo HTML, que abre com dois cliques e sem internet:

```bash
cd kim
npm i --no-save esbuild
node dev/baixavel.mjs          # cria "Hora de dar tchau.html"
```

## Acrescentar uma cena

1. Escreva os textos em `js/content/` e a cena em `js/scenes/`.
2. Coloque a cena em `CENAS`, em `js/scenes/index.js`, na posição em que ela acontece. Ela emenda na anterior e na seguinte.
3. A casa aceita variações: `criarCasa(periodo, { semIrmao, paisBagunca, destruida, hora })`.

Não troque os `id` de cenas e tarefas que já existem: os jogos salvos dependem deles.

Terceiros: Three.js r160 (MIT) em `lib/`; fontes sob OFL em `fonts/`.
