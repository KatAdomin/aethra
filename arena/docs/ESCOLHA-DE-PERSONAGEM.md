# Escolha de personagem

## Personagens, no lobby

- À esquerda, todos os personagens em três por fileira, com rolagem. Os bloqueados têm cadeado e o que já rendeu honra mostra o número.
- Tocar em um deles põe o personagem na base. Arrastar a cena gira.
- Embaixo da base fica a ficha: papel, atributos, passiva, ataque, habilidades e Formação. Tocar em uma habilidade mostra a animação.
- Celular deitado: não cabe embaixo, então a ficha vai para a direita.
- A Personalização usa a mesma lista.
- O personagem só é trocado por aqui ou na Personalização: a tela inicial não tem botões para isso.

## Antes da batalha

- A equipe aparece em cena da esquerda para a direita, conforme cada um confirma. Você aparece escurecido enquanto ainda está olhando, sempre depois de quem já confirmou.
- Cada pessoa tem nome, plaqueta (vida, dano por segundo e alcance do ataque básico, velocidade) e uma cor na ficha: azul é você, laranja é a equipe.
- A ficha "?" sorteia entre os que você pode usar.
- Fora da Ranqueada não existe vez de escolher: bots e pessoas confirmam quando quiserem. Se um bot da sua equipe estava com o personagem que você confirmou, ele pega outro.
- Quando todos estão prontos, a luta começa em até 3 segundos.
- Na Ranqueada a tela é a mesma, com a ordem do Draft (`shared/draft.js`): cada lugar da cena é uma posição da ordem. Os banidos ficam no topo, e os inimigos aparecem em retratos.
- No treino e nas partidas, trocar de personagem abre a mesma tela.

## Onde mexer

- `shared/sim/match.js`: `choose` (confirma), `ponder` (tempo dos bots), `hurry` (todos prontos). A ordem vai na lista de jogadores, no campo `c`.
- `client/src/select.js`: fichas, colunas e a tela. `stats`, em `client/src/dom.js`, calcula a plaqueta.
- `client/src/showroom.js`: `setLine`, `aimLine` e `stepLine` desenham a equipe. `TALL` é quanto do corpo aparece quando sobra largura.
- Testes: `tests/select.test.mjs`.
