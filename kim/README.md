# Hora de dar tchau

O prólogo completo, em uma história só: três dias e a manhã de sábado, sem telas no meio.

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
| Inventário | I | bolsa no canto |
| Pausar | ESC | botão no canto |

Para testar a interface de celular no PC, use `http://localhost:8000/#toque`.

## Onde editar

| Quero mudar… | Arquivo |
|---|---|
| Diálogos, narrações, tarefas, descrições dos objetos | `js/content/`: `dialogos.js` (primeiro dia), `capitulo1.js` (segundo), `capitulo2.js` (terceiro) e `final.js` (sábado) |
| Itens do inventário (nome, descrição, desenho) | `ITENS` em `js/content/final.js` |
| Perguntas do quiz (3 grupos, uma sorteada de cada) | `js/content/perguntas.js` |
| Ordem das cenas e o que aparece no menu Cenas | `js/scenes/index.js` |
| O que acontece em cada cena | `js/scenes/`: `c01…c13` (primeiro dia), `k1_*` (segundo), `k2_*` (terceiro) e `f1…f3` (sábado) |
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
