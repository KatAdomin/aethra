# Trailers de Kaisen X

O trailer de lançamento (148 segundos, a TV de 41 canais) fica em `tv/` e tem o seu próprio `README.md`. Os dois usam o mesmo motor (`film.js`, `render.mjs`, `page.html`) e a mesma pasta `shots/`.

## Primeiro trailer

Filme de 101 segundos (1920×1080, 24 q/s, 96 BPM) desenhado quadro a quadro com os modelos do jogo.

1. `./tudo.sh 1`, `./tudo.sh 2`, `./tudo.sh 3`: renderiza os planos de `shots/` em `dist/trailer/planos` (três filas ao mesmo tempo, cerca de uma hora e meia sem placa de vídeo).
2. `python3 trilha.py`: compõe a trilha e os efeitos em `dist/trailer/trilha.wav` (precisa de numpy, scipy, `fluidsynth`, `fluid-soundfont-gm` e `musescore-general-soundfont`).
3. `node comp.mjs`: monta os quadros finais em `dist/trailer/quadros` (cortes, letreiros, logo e grão).
4. `./filme.sh`: junta imagem e som em `dist/trailer/kaisen-x.mp4`.

`corte.json` é a montagem: nome do plano, duração em batidas (15 quadros cada) e quadro inicial. Imagem e som leem o mesmo arquivo. Para ver quadros soltos: `./ver.sh "duelo.a:30,100 gelo.a:285" 960 3`.

Fontes em `fonts/`: Reggae One e New Tegomin (licença OFL).
