# Modelos refeitos: terceira leva

Personagens 32 a 39, com o mesmo encaixe fino das levas anteriores ([1](MODELOS-REFEITOS-1.md), [2](MODELOS-REFEITOS-2.md)). O que entrou de novo:

| O que mudou | Como |
| --- | --- |
| Folhas com pose | O 36, o 37 e o 38 têm um braço na cintura ou segurando a vassoura. `POSE`, em `tools/sheets.py`, monta cada vista com o lado livre espelhado e apaga o objeto. A cabeça inclinada do 37 volta para o meio do corpo |
| Óculos | Os do 32, do 35 e do 36 são peças próprias, pintadas pela folha. O rosto atrás deles é pele lisa |
| Suspensórios | No 35 e no 39 só a frente e as costas pintam a tira: ela não aparece mais dobrada de lado |
| Linhas finas | O zíper do 32 e do 36 sai inteiro: `seal`, em `fit.bake`, fecha o traço preto antes de recuar a borda |
| Cor de preenchimento | O que a folha não mostra recebe a cor da própria peça, sem manchas escuras no cabelo, na gola e na pele |
| Papel do 38 | As tiras têm cor lisa e largura maior; o corpo por baixo segue a folha |
| Saia do 33 | Cada metade acompanha uma perna, como no 22 |

Área fora do lugar na silhueta, sobre a área da figura (frente): de 7,0 a 17,8% na malha de partida para 3,6 a 12,0%. O maior valor é o do 37, porque na folha os braços estão na cintura e no modelo descem soltos.

- Esqueleto, animações, tamanho e regras do jogo não mudaram.
- Na corrida, a bota de trás do 33 ainda aparece por baixo da saia.
- As skins desses personagens continuam com a malha anterior.
- O 40 ainda usa o modelo antigo: a folha dele não veio nesta leva.
