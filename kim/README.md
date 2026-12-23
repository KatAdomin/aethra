# Hora de dar tchau

Prólogo (Um dia como qualquer outro), Capítulo 1 e Capítulo 2. Cada um continua o anterior.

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
| Pausar | ESC | botão no canto |

Para testar a interface de celular no PC, use `http://localhost:8000/#toque`.

## Onde editar

| Quero mudar… | Arquivo |
|---|---|
| Diálogos, narrações, tarefas, descrições dos objetos | `js/content/dialogos.js` (prólogo), `capitulo1.js` e `capitulo2.js` na mesma pasta |
| Perguntas do quiz (3 grupos, uma sorteada de cada) | `js/content/perguntas.js` |
| Capítulos, ordem das cenas e partes do menu Cenas | `js/scenes/index.js` |
| O que acontece em cada cena | `js/scenes/c01…c13` (prólogo), `k1_*` (Capítulo 1) e `k2_*` (Capítulo 2) |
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
- **Progresso** (`core/save.js`) é salvo no navegador a cada cena e a cada tarefa concluída.
- **Modelos** são gerados por código; não há arquivos de modelo, textura ou áudio.
- `dev/modelos.html` mostra os personagens isolados (`?q=kim`, `?q=todos`).

## Versão para baixar

A cada entrega, gere também o jogo em um único arquivo HTML, que abre com dois cliques e sem internet:

```bash
cd kim
npm i --no-save esbuild
node dev/baixavel.mjs          # cria "Hora de dar tchau.html"
```

## Criar o próximo capítulo

1. Em `js/scenes/index.js`, acrescente o capítulo em `CAPITULOS` e as cenas em `CENAS`, com o `cap` dele.
2. Escreva os textos em `js/content/` e as cenas em `js/scenes/`. A tela de fim, o menu e o salvamento já leem essa lista.
3. A casa aceita variações: `criarCasa(periodo, { semIrmao, paisBagunca, hora })`.

Não troque os `id` de cenas e tarefas que já existem: os jogos salvos dependem deles.

Terceiros: Three.js r160 (MIT) em `lib/`; fontes sob OFL em `fonts/`.
