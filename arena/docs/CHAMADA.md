# Chamada

Um painel no canto inferior esquerdo da tela inicial, com uma barra de cinco pedaços. Cada vitória enche um. Com a barra cheia, a pessoa escolhe um personagem bloqueado e luta contra ele, um contra um. Se vencer, ele é dela.

## Regras

- **O que enche a barra**: vitória em partida que vale honra (botão Jogar, inclusive Ranqueada). Na versão sem servidor, vitória contra bots. Sala com código, treino, vitória parado o tempo todo e a própria Chamada não contam. Vitórias a mais ficam para a barra seguinte.
- **Quem dá para libertar**: os bloqueados comuns. O personagem do passe e o prêmio da Ranqueada têm o próprio caminho.
- **A luta**: mapa sorteado. Cada eliminação vale um ponto, e cair sozinho dá o ponto ao outro. A cada ponto os dois voltam para a base, com vida cheia e recargas prontas, e a contagem recomeça; ninguém sai da base durante ela. Vence quem fizer 3.
- **Ajuda**: o personagem que está sendo libertado leva 1,5× de dano.
- **Fim**: a Chamada só é gasta no fim da luta. Perder, empatar ou sair no meio gasta e não liberta. Desistir na tela de escolha não gasta. Aos 8 minutos vence quem estiver na frente; empatado, a próxima eliminação decide por mais 1 minuto.
- Não mexe em honra, moedas, passe nem registro de partidas.

## Onde fica

| O quê | Arquivo |
|---|---|
| Vitórias por Chamada (`CALL`), quem pode, gastar e libertar | `shared/honor.js` |
| Pontos, contagem, tempo e dano a mais (`DUEL`) | `shared/modes/call.js` |
| Contagem e textos durante a luta | `client/src/modes/call.js` |
| Painel e seção do lobby | `client/src/lobby/sections/call.js` |
| Sala de uma pessoa, decidida pelo servidor | `server/lobby.js` (`foe`), `server/accounts.js` (`called`) |

## Bloqueio de volta

Os personagens voltaram a ficar bloqueados (`FREE = false` em `shared/honor.js`): a conta começa com os quatro iniciais e consegue o resto na Chamada, na Loja, no Caminho da honra, no passe ou na Ranqueada. Quem tinha liberado algum de verdade continua com ele, e quem recebeu diamantes no lugar do personagem do passe agora fica com os dois.
