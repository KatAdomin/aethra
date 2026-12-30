# Megumi refeito

Passa a lutar de perto. O mergulho nas sombras, a passiva e o lobo não mudaram.

| Golpe | O que faz |
| --- | --- |
| **Kento** (básico) | Três cortes de espada bem de perto: 71, 71 e 103 de dano. O terceiro vem de cima e empurra. |
| **Mergulho nas Sombras** | Igual. A passiva também: sair dele aumenta o dano por alguns segundos. |
| **Caçador Sombrio** | Igual. |
| **Ave do Trovão** (11 s) | A ave sai da sombra e voa até o oponente na mira. Atravessa quem encontra, causa 60 de dano elétrico e paralisa por 1,1 s. |
| **Ritual da Roda** (suprema) | 2,8 s parado fazendo o ritual. No fim, o colosso chega com 2250 de vida e luta por 15 s. |

- **Vida:** de 810 para 1060.
- **Interromper o ritual:** só matando. Atordoar ou silenciar não para. Se ele cair no meio, a suprema é perdida.
- **Colosso:** varre com a lâmina (127), bate os dois punhos no chão (177, em área) e salta em quem está longe (144). Todo golpe tem preparo visível. Tem barra de vida em cima, pode ser derrubado e a mira do toque gruda nele. O dano dele não carrega a suprema.
- **Cura:** o Megumi não cura mais; a zona que curava saiu com o kit antigo.
- **Bots:** guardam o ritual para quando estão com vida e atacam quem está fazendo um.
- **Equilíbrio:** 53% de vitórias em 517 partidas simuladas só com bots.

## Onde fica

- `shared/characters/character03.js`: números. `shared/sim/beasts.js`: ave e colosso.
- `client/src/effects/bird.js`: a ave, pena por pena, a partir da folha. `client/src/effects/character03.js`: efeitos.
- `tools/cast/general.py` gera `client/assets/creatures/general.glb` com `python3 tools/build_cast.py general`.
- `tests/ritual.test.mjs`: espada, ave, ritual completo, ritual interrompido.
