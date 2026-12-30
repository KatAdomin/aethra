# Vídeo de gameplay

O jogo de verdade, gravado quadro a quadro com o relógio trocado. Quem joga é um piloto automático, contra bots.

1. `node busca.mjs saida.json 125 30 24 '{"hero":"character01","mode":"altar","map":"map01"}'` procura as melhores jogadas; a mesma semente repete a mesma partida.
2. `node espia.mjs pasta '{partida}' inicio fim passo` mostra um trecho em miniaturas.
3. `roteiro.json` guarda os trechos escolhidos e a câmera lenta; `corte.json` guarda a ordem e a duração, em batidas.
4. `node grava.mjs gojo,geto` grava as cenas em `dist/gameplay/cenas` (cerca de 1,3 s por quadro).
5. `python3 trilha.py` faz a música e mistura o som do jogo.
6. `node montagem.mjs` monta cortes e letreiros (usa a logo e as imagens do trailer), `python3 clarao.py` acusa piscadas e `./video.sh` gera `dist/gameplay/kaisen-x-gameplay.mp4`.
