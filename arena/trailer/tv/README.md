# Trailer de lançamento: a TV de 41 canais

148 segundos, 1920×1080, 24 q/s, 120 BPM (74 compassos de 48 quadros). Oito rivais brigam pelo controle remoto; o número do canal é o número do personagem. Cada programa canta o verso seguinte da mesma música, no gênero dele e na mesma harmonia, e no refrão todos os gêneros tocam juntos.

| Arquivo | O que é |
| --- | --- |
| `letra.json` | versos, melodia e quem canta (`bar` = compasso em que entra) |
| `cantor.py` | canta os versos (`dist/tv/voz`) e grava as bocas em `boca.json` |
| `som.py`, `trilha.py` | instrumentos, efeitos, arranjo e mistura (`dist/tv/trilha.wav`) |
| `corte.js` | a montagem: plano, quadros e canal |
| `comp.html`, `comp.mjs` | grafismos de cada canal, troca de canal, parede de TVs, créditos |
| `suave.py`, `filme.sh` | segura piscadas (roda dentro do `filme.sh`) e junta imagem e som |
| `esporte.json`, `caca.*`, `grava.mjs` | partidas reais contra bots para o canal 38: procura os lances e grava |
| `../shots/` | os planos em 3D; `tvkit.js`, `sets.js` e `bocas.js` são o estúdio, os cenários e a sincronia labial |

Para refazer tudo, nesta ordem: `python3 cantor.py`, `node grava.mjs`, `./render.sh 4`, `python3 trilha.py`, `./filme.sh`. O desenho dos planos é a parte longa; plano pronto ganha um `.ok` em `dist/tv/planos` e não é refeito (apague o `.ok` para refazer). Conferência: `./ver.sh`, `folhac.py`, `som_ver.py` e `../clarao.py ../dist/tv/quadros/` (piscadas).

Precisa de numpy, scipy, `fluidsynth`, `fluid-soundfont-gm`, `musescore-general-soundfont`, `espeak-ng`, `mbrola`, `mbrola-br1` a `mbrola-br4`.

Licenças: as fontes são OFL. As vozes MBROLA brasileiras podem ser usadas e distribuídas de graça, mas não dentro de um produto vendido sem autorização dos autores; se o trailer for usado para vender algo, troque as vozes por cantores ou peça a autorização.
