# Personagem 40 e o passe "Mestre das Maldições"

O passe inteiro é dele. O personagem sai no nível 1 e a roupa de monge no nível 30, o último, os dois na trilha livre: ninguém precisa abrir a trilha extra para ter os dois.

## O personagem

Duelista, vida 625, velocidade 6,6.

- **Enxame de Maldições** (ataque): Maldições pequenas que perseguem de leve. A quinta é maior: fere mais e estoura.
- **Arraia Voadora** (12 s): Monta na arraia e voa por alguns segundos.
- **Dragão Arco-Íris** (13 s): O dragão avança em linha reta e carrega os inimigos junto. Aliados no caminho ficam mais rápidos.
- **Desfile de Maldições** (16 s): Três maldições saem da sombra e caçam quem estiver por perto.
- **Uzumaki** (suprema): Funde todas as maldições em uma espiral e dispara um raio largo, que segue a mira e empurra.

Medido com 70 partidas só de bots, sempre com ele em campo: venceu 53%.

Enquanto o passe estiver aberto, ele não está à venda e não sai no Caminho da honra, nem na versão com todos os personagens liberados (`PASS_HERO`, em `shared/honor.js`). Quem ainda não o tem pode testá-lo no treino. Os bots usam ele normalmente.

## Recompensas

| Nível | Livre | Extra |
|---|---|---|
| 1 | O personagem | Cartão Desfile |
| 6 | | Ícone Uzumaki |
| 8 | Ícone Maldição Engolida | |
| 12 | | Chegada Saída da Sombra |
| 16 | Pegada Olho no Chão | |
| 18 | | Moldura Rosário |
| 22 | Título Engolidor de Maldições | |
| 24 | | Eliminação Engolido |
| 28 | | Gesto Engolir |
| 30 | **Skin Monge** | Título Mestre das Maldições |

Nos outros níveis saem moedas e diamantes. Chegada, eliminação, pegada e gesto servem em qualquer personagem.

Cada nível pede 500 de experiência. Uma vitória dá 150, uma derrota 80, e o desempenho soma até 60: são umas três partidas para o nível 1 e perto de cem para o 30. Os números ficam em `xp`, em `shared/season.js`.

**Para levar a skin à trilha extra**, mude a linha `30: 'skin.character40.monk'` de `free` para `plus` em `PRIZES.curses`, em `shared/pass.js`.

## Onde está cada parte

| O quê | Onde |
|---|---|
| Atributos e habilidades | `shared/characters/character40.js` |
| Modelo e skin | `tools/cast/character40.py` e `tools/outfits/character40_monk.py` |
| Efeitos das habilidades | `client/src/effects/character40.js` |
| Maldições usadas nas habilidades e no passe | `client/src/effects/curses.js` |
